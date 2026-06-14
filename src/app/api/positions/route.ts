import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";

// Helper price map
const basePrices: Record<string, number> = {
  BTC: 67240.5,
  ETH: 3485.2,
  SOL: 164.75,
};

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get positions
    const positions = await db.position.findMany({
      where: {
        userId: session.userId,
        status: { in: ["OPEN", "PENDING"] },
      },
      orderBy: { createdAt: "desc" },
    });

    // Get past trades
    const trades = await db.trade.findMany({
      where: { userId: session.userId },
      orderBy: { closedAt: "desc" },
      take: 50,
    });

    // Get alerts
    const alerts = await db.priceAlert.findMany({
      where: { userId: session.userId, isActive: true },
      orderBy: { createdAt: "desc" },
    });

    // Get notifications
    const notifications = await db.notification.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 30,
    });

    return NextResponse.json({
      positions,
      trades,
      alerts,
      notifications,
    });
  } catch (error: any) {
    console.error("Fetch Positions Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST endpoint to handle close position or cancel limit order
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { action, positionId } = await req.json();

    if (!positionId) {
      return NextResponse.json({ error: "Position ID is required" }, { status: 400 });
    }

    const position = await db.position.findUnique({
      where: { id: positionId },
    });

    if (!position || position.userId !== session.userId) {
      return NextResponse.json({ error: "Position not found" }, { status: 404 });
    }

    // Cancel Pending Limit Order
    if (action === "cancel") {
      if (position.status !== "PENDING") {
        return NextResponse.json({ error: "Can only cancel pending orders" }, { status: 400 });
      }

      await db.position.update({
        where: { id: positionId },
        data: { status: "CLOSED" }, // Or we can delete it. Let's mark it as CLOSED so it won't trigger.
      });

      await db.notification.create({
        data: {
          userId: session.userId,
          type: "INFO",
          message: `Cancelled limit order for ${position.amount} ${position.asset}`,
        },
      });

      return NextResponse.json({ message: "Limit order cancelled successfully" });
    }

    // Close Open Position
    if (action === "close") {
      if (position.status !== "OPEN") {
        return NextResponse.json({ error: "Position is not open" }, { status: 400 });
      }

      const assetPrice = basePrices[position.asset] || 100.0;
      // Drift the exit price slightly
      const randomDrift = (Math.random() - 0.5) * 0.001;
      const exitPrice = parseFloat((assetPrice * (1 + randomDrift)).toFixed(2));

      // Calculate PnL
      const isBuy = position.side === "BUY";
      const pnl = isBuy
        ? (exitPrice - position.entryPrice) * position.amount
        : (position.entryPrice - exitPrice) * position.amount;

      const initialCost = position.amount * position.entryPrice;
      const refundAmount = initialCost + pnl;

      // Close the position, record the trade, and refund user balance
      await db.$transaction(async (tx) => {
        // 1. Update position status
        await tx.position.update({
          where: { id: positionId },
          data: { status: "CLOSED" },
        });

        // 2. Adjust User balance
        await tx.user.update({
          where: { id: session.userId },
          data: { demoBalance: { increment: refundAmount } },
        });

        // 3. Create Trade record
        await tx.trade.create({
          data: {
            userId: session.userId,
            asset: position.asset,
            side: position.side,
            amount: position.amount,
            entryPrice: position.entryPrice,
            exitPrice,
            pnl,
            type: position.type,
          },
        });

        // 4. Create Notification
        await tx.notification.create({
          data: {
            userId: session.userId,
            type: "SUCCESS",
            message: `Closed ${position.side} position for ${position.amount} ${position.asset} at $${exitPrice}. PnL: $${pnl.toFixed(2)}`,
          },
        });
      });

      return NextResponse.json({
        message: "Position closed successfully",
        exitPrice,
        pnl,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    console.error("Close Position Error:", error);
    return NextResponse.json(
      { error: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
