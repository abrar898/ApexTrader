import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";

// Helper to get current price (same as in prices API)
const basePrices: Record<string, number> = {
  BTC: 67240.5,
  ETH: 3485.2,
  SOL: 164.75,
};

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { asset, side, type, amount, limitPrice, stopLoss, takeProfit } = await req.json();

    if (!asset || !side || !type || !amount) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
    }

    // Get current price of asset
    // Since we fluctuate prices, let's fetch or query from our local pricing module or state.
    // We can also fetch the current price directly by doing a mock lookup here
    const basePrice = basePrices[asset] || 100.0;
    // Let's add slight random fluctuation to simulate dynamic execution
    const randomDrift = (Math.random() - 0.5) * 0.001;
    const entryPrice = parseFloat((basePrice * (1 + randomDrift)).toFixed(2));

    const user = await db.user.findUnique({
      where: { id: session.userId },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const cost = numAmount * (type === "LIMIT" && limitPrice ? parseFloat(limitPrice) : entryPrice);

    if (type === "MARKET") {
      // Check balance
      if (user.demoBalance < cost) {
        return NextResponse.json(
          { error: `Insufficient demo balance. Required: $${cost.toFixed(2)}, Available: $${user.demoBalance.toFixed(2)}` },
          { status: 400 }
        );
      }

      // Create Position and deduct balance
      const position = await db.$transaction(async (tx) => {
        // Deduct balance
        await tx.user.update({
          where: { id: user.id },
          data: { demoBalance: { decrement: cost } },
        });

        // Create position
        return tx.position.create({
          data: {
            userId: user.id,
            asset,
            side,
            type,
            amount: numAmount,
            entryPrice,
            stopLoss: stopLoss ? parseFloat(stopLoss) : null,
            takeProfit: takeProfit ? parseFloat(takeProfit) : null,
            status: "OPEN",
          },
        });
      });

      // Notify
      await db.notification.create({
        data: {
          userId: user.id,
          type: "SUCCESS",
          message: `Opened ${side} position: ${numAmount} ${asset} at $${entryPrice}`,
        },
      });

      return NextResponse.json({ message: "Market order executed", position });
    } else if (type === "LIMIT") {
      if (!limitPrice) {
        return NextResponse.json({ error: "Limit price is required for Limit orders" }, { status: 400 });
      }

      const numLimitPrice = parseFloat(limitPrice);
      if (isNaN(numLimitPrice) || numLimitPrice <= 0) {
        return NextResponse.json({ error: "Invalid limit price" }, { status: 400 });
      }

      // For limit orders, we don't deduct balance until the order is actually filled!
      // But we verify they have the balance right now as a warning/guard.
      if (user.demoBalance < cost) {
        return NextResponse.json(
          { error: `Insufficient demo balance for this limit order. Cost: $${cost.toFixed(2)}, Available: $${user.demoBalance.toFixed(2)}` },
          { status: 400 }
        );
      }

      const position = await db.position.create({
        data: {
          userId: user.id,
          asset,
          side,
          type,
          amount: numAmount,
          entryPrice: 0.0, // entryPrice is set when filled
          limitPrice: numLimitPrice,
          stopLoss: stopLoss ? parseFloat(stopLoss) : null,
          takeProfit: takeProfit ? parseFloat(takeProfit) : null,
          status: "PENDING",
        },
      });

      // Notify
      await db.notification.create({
        data: {
          userId: user.id,
          type: "INFO",
          message: `Placed Limit order to ${side} ${numAmount} ${asset} at $${numLimitPrice}`,
        },
      });

      return NextResponse.json({ message: "Limit order placed", position });
    }

    return NextResponse.json({ error: "Invalid order type" }, { status: 400 });
  } catch (error: any) {
    console.error("Trade Error:", error);
    return NextResponse.json(
      { error: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
