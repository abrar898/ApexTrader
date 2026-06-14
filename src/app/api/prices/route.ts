import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";

// Global in-memory prices that persist during the server lifecycle
type Asset = "BTC" | "ETH" | "SOL";

interface PriceState {
  price: number;
  change24h: number;
  high24h: number;
  low24h: number;
}

const basePrices: Record<Asset, PriceState> = {
  BTC: { price: 67240.5, change24h: 2.45, high24h: 68100.0, low24h: 65400.0 },
  ETH: { price: 3485.2, change24h: -1.15, high24h: 3600.0, low24h: 3410.0 },
  SOL: { price: 164.75, change24h: 5.82, high24h: 168.5, low24h: 153.2 },
};

// Global pricing state
let currentPrices: Record<Asset, PriceState> = { ...basePrices };
let lastUpdate = Date.now();

function updatePrices() {
  const now = Date.now();
  const secondsElapsed = (now - lastUpdate) / 1000;
  if (secondsElapsed < 1) return; // limit updates to max once per second

  for (const asset of ["BTC", "ETH", "SOL"] as Asset[]) {
    const state = currentPrices[asset];
    const volatility = asset === "BTC" ? 0.0003 : asset === "ETH" ? 0.0005 : 0.0008; // volatility per update
    const changePercent = (Math.random() - 0.5) * volatility;
    
    // Calculate new price
    state.price = parseFloat((state.price * (1 + changePercent)).toFixed(2));
    
    // Bound changes within reason and adjust high/low
    if (state.price > state.high24h) state.high24h = state.price;
    if (state.price < state.low24h) state.low24h = state.price;
    
    // Update daily change (random walk with standard reversion)
    state.change24h = parseFloat((state.change24h + changePercent * 100).toFixed(2));
  }
  lastUpdate = now;
}

// Check and execute Limit Orders, Stop Loss, Take Profit, and Price Alerts
async function checkSystemTriggers() {
  try {
    // 1. Process Pending Limit Orders
    const pendingPositions = await db.position.findMany({
      where: { status: "PENDING" },
    });

    for (const pos of pendingPositions) {
      const asset = pos.asset as Asset;
      const currentVal = currentPrices[asset]?.price;
      if (!currentVal) continue;

      let trigger = false;
      if (pos.side === "BUY" && pos.limitPrice && currentVal <= pos.limitPrice) {
        trigger = true;
      } else if (pos.side === "SELL" && pos.limitPrice && currentVal >= pos.limitPrice) {
        trigger = true;
      }

      if (trigger) {
        // Execute position - transition from PENDING to OPEN
        await db.position.update({
          where: { id: pos.id },
          data: {
            status: "OPEN",
            entryPrice: currentVal,
          },
        });

        // Add Notification
        await db.notification.create({
          data: {
            userId: pos.userId,
            type: "SUCCESS",
            message: `Limit Order Filled: ${pos.side} ${pos.amount} ${pos.asset} at $${currentVal}`,
          },
        });
      }
    }

    // 2. Check Open Positions for Stop Loss / Take Profit
    const openPositions = await db.position.findMany({
      where: { status: "OPEN" },
    });

    for (const pos of openPositions) {
      const asset = pos.asset as Asset;
      const currentVal = currentPrices[asset]?.price;
      if (!currentVal) continue;

      let closeTrigger = false;
      let exitReason = "";

      // Long position (BUY)
      if (pos.side === "BUY") {
        if (pos.stopLoss && currentVal <= pos.stopLoss) {
          closeTrigger = true;
          exitReason = `Stop Loss triggered at $${currentVal}`;
        } else if (pos.takeProfit && currentVal >= pos.takeProfit) {
          closeTrigger = true;
          exitReason = `Take Profit triggered at $${currentVal}`;
        }
      }
      // Short position (SELL)
      else if (pos.side === "SELL") {
        if (pos.stopLoss && currentVal >= pos.stopLoss) {
          closeTrigger = true;
          exitReason = `Stop Loss triggered at $${currentVal}`;
        } else if (pos.takeProfit && currentVal <= pos.takeProfit) {
          closeTrigger = true;
          exitReason = `Take Profit triggered at $${currentVal}`;
        }
      }

      if (closeTrigger) {
        // Calculate PnL
        const pnl = pos.side === "BUY" 
          ? (currentVal - pos.entryPrice) * pos.amount 
          : (pos.entryPrice - currentVal) * pos.amount;

        // Close position
        await db.$transaction([
          // Update position status
          db.position.update({
            where: { id: pos.id },
            data: { status: "CLOSED" },
          }),
          // Update User balance
          db.user.update({
            where: { id: pos.userId },
            data: { demoBalance: { increment: pnl } },
          }),
          // Create Trade Record
          db.trade.create({
            data: {
              userId: pos.userId,
              asset: pos.asset,
              side: pos.side,
              amount: pos.amount,
              entryPrice: pos.entryPrice,
              exitPrice: currentVal,
              pnl,
              type: pos.type,
            },
          }),
          // Notify user
          db.notification.create({
            data: {
              userId: pos.userId,
              type: "ALERT",
              message: `Closed Position ${pos.asset} (${pos.side}): ${exitReason}. PnL: $${pnl.toFixed(2)}`,
            },
          }),
        ]);
      }
    }

    // 3. Process Price Alerts
    const activeAlerts = await db.priceAlert.findMany({
      where: { isActive: true },
    });

    for (const alert of activeAlerts) {
      const asset = alert.asset as Asset;
      const currentVal = currentPrices[asset]?.price;
      if (!currentVal) continue;

      let triggered = false;
      if (alert.direction === "ABOVE" && currentVal >= alert.targetPrice) {
        triggered = true;
      } else if (alert.direction === "BELOW" && currentVal <= alert.targetPrice) {
        triggered = true;
      }

      if (triggered) {
        await db.$transaction([
          db.priceAlert.update({
            where: { id: alert.id },
            data: { isActive: false },
          }),
          db.notification.create({
            data: {
              userId: alert.userId,
              type: "ALERT",
              message: `Price Alert Triggered: ${alert.asset} has gone ${alert.direction.toLowerCase()} $${alert.targetPrice}! Current price is $${currentVal}.`,
            },
          }),
        ]);
      }
    }
  } catch (err) {
    console.error("System trigger processor error:", err);
  }
}

export async function GET(req: NextRequest) {
  updatePrices();
  
  // Asynchronously trigger check for alerts/orders
  // Avoid awaiting to keep price retrieval extremely fast
  checkSystemTriggers().catch(console.error);

  return NextResponse.json({
    timestamp: Date.now(),
    prices: currentPrices,
  });
}

// POST endpoint to handle setting a new price alert or listing existing alerts
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { action } = body;

    if (action === "create_alert") {
      const { asset, targetPrice, direction } = body;
      
      if (!asset || !targetPrice || !direction) {
        return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
      }

      const alert = await db.priceAlert.create({
        data: {
          userId: session.userId,
          asset,
          targetPrice: parseFloat(targetPrice),
          direction,
        },
      });

      return NextResponse.json({ message: "Price alert created", alert });
    }

    if (action === "delete_alert") {
      const { id } = body;
      if (!id) return NextResponse.json({ error: "Missing ID" }, { status: 400 });

      await db.priceAlert.deleteMany({
        where: {
          id,
          userId: session.userId,
        },
      });

      return NextResponse.json({ message: "Alert deleted successfully" });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error: any) {
    console.error("Price Alert Error:", error);
    return NextResponse.json(
      { error: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
