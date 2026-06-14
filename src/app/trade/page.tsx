"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight, 
  RefreshCw, 
  LogOut, 
  Bell, 
  Trash2, 
  FileText, 
  Layers, 
  Plus, 
  CheckCircle,
  AlertTriangle
} from "lucide-react";

interface User {
  id: string;
  email: string;
  demoBalance: number;
  role: string;
}

interface PriceState {
  price: number;
  change24h: number;
  high24h: number;
  low24h: number;
}

interface Position {
  id: string;
  asset: string;
  side: string;
  type: string;
  amount: number;
  entryPrice: number;
  limitPrice: number | null;
  stopLoss: number | null;
  takeProfit: number | null;
  status: string;
  createdAt: string;
}

interface Trade {
  id: string;
  asset: string;
  side: string;
  amount: number;
  entryPrice: number;
  exitPrice: number;
  pnl: number;
  type: string;
  closedAt: string;
}

interface Alert {
  id: string;
  asset: string;
  targetPrice: number;
  direction: string;
}

interface Notification {
  id: string;
  message: string;
  type: string;
  createdAt: string;
  isRead: boolean;
}

// Generate historical candlesticks for lightweight-charts
function generateHistoricalData(baseVal: number, count = 150) {
  const data = [];
  let time = Math.floor(Date.now() / 1000) - count * 60;
  let val = baseVal;
  
  for (let i = 0; i < count; i++) {
    const change = (Math.random() - 0.5) * (baseVal * 0.003);
    const open = val;
    const close = val + change;
    const high = Math.max(open, close) + Math.random() * (baseVal * 0.001);
    const low = Math.min(open, close) - Math.random() * (baseVal * 0.001);
    
    data.push({
      time: time as any,
      open: parseFloat(open.toFixed(2)),
      high: parseFloat(high.toFixed(2)),
      low: parseFloat(low.toFixed(2)),
      close: parseFloat(close.toFixed(2)),
    });
    
    val = close;
    time += 60; // 1-minute increments
  }
  return data;
}

export default function TradePage() {
  const router = useRouter();
  
  // App State
  const [user, setUser] = useState<User | null>(null);
  const [selectedAsset, setSelectedAsset] = useState<"BTC" | "ETH" | "SOL">("BTC");
  const [prices, setPrices] = useState<Record<string, PriceState>>({
    BTC: { price: 67240.5, change24h: 2.45, high24h: 68100.0, low24h: 65400.0 },
    ETH: { price: 3485.2, change24h: -1.15, high24h: 3600.0, low24h: 3410.0 },
    SOL: { price: 164.75, change24h: 5.82, high24h: 168.5, low24h: 153.2 },
  });
  
  const [positions, setPositions] = useState<Position[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  
  // Order Form State
  const [orderSide, setOrderSide] = useState<"BUY" | "SELL">("BUY");
  const [orderType, setOrderType] = useState<"MARKET" | "LIMIT">("MARKET");
  const [amount, setAmount] = useState<string>("0.1");
  const [limitPrice, setLimitPrice] = useState<string>("");
  const [stopLoss, setStopLoss] = useState<string>("");
  const [takeProfit, setTakeProfit] = useState<string>("");
  const [tradeLoading, setTradeLoading] = useState(false);
  const [tradeError, setTradeError] = useState("");
  const [tradeSuccess, setTradeSuccess] = useState("");

  // Alert Form State
  const [alertPrice, setAlertPrice] = useState<string>("");
  const [alertDirection, setAlertDirection] = useState<"ABOVE" | "BELOW">("ABOVE");

  // Chart References
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const candleSeriesRef = useRef<any>(null);
  const [chartInitialized, setChartInitialized] = useState(false);

  // Tab State
  const [activeTab, setActiveTab] = useState<"positions" | "history" | "notifications">("positions");

  // Initialize and update Chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    let chart: any;
    
    // Dynamically load Lightweight Charts to prevent SSR issues
    import("lightweight-charts").then(({ createChart, CandlestickSeries }) => {
      if (!chartContainerRef.current) return;
      
      // Clear container in case of re-render
      chartContainerRef.current.innerHTML = "";

      chart = createChart(chartContainerRef.current, {
        width: chartContainerRef.current.clientWidth,
        height: 380,
        layout: {
          background: { color: "#181a20" },
          textColor: "#848e9c",
        },
        grid: {
          vertLines: { color: "rgba(43, 49, 57, 0.5)" },
          horzLines: { color: "rgba(43, 49, 57, 0.5)" },
        },
        crosshair: {
          mode: 0,
        },
        timeScale: {
          timeVisible: true,
          secondsVisible: false,
        },
      });

      const candleSeries = chart.addSeries(CandlestickSeries, {
        upColor: "#0ecb81",
        downColor: "#f6465d",
        borderUpColor: "#0ecb81",
        borderDownColor: "#f6465d",
        wickUpColor: "#0ecb81",
        wickDownColor: "#f6465d",
      });

      candleSeriesRef.current = candleSeries;

      // Populate with custom history
      const initialData = generateHistoricalData(prices[selectedAsset].price, 100);
      candleSeries.setData(initialData);
      
      setChartInitialized(true);
    });

    const handleResize = () => {
      if (chart && chartContainerRef.current) {
        chart.applyOptions({ width: chartContainerRef.current.clientWidth });
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      if (chart) {
        chart.remove();
      }
      setChartInitialized(false);
      candleSeriesRef.current = null;
    };
  }, [selectedAsset]);

  // Handle live price feeding into the chart
  useEffect(() => {
    if (chartInitialized && candleSeriesRef.current) {
      const activePrice = prices[selectedAsset].price;
      const now = Math.floor(Date.now() / 1000);
      
      try {
        candleSeriesRef.current.update({
          time: now as any,
          open: activePrice,
          high: activePrice + (Math.random() * 2),
          low: activePrice - (Math.random() * 2),
          close: activePrice,
        });
      } catch (e) {
        // Suppress update glitches on transition
      }
    }
  }, [prices, selectedAsset, chartInitialized]);

  // Fetch User and Session
  const fetchUser = async () => {
    try {
      const res = await fetch("/api/auth/me");
      if (!res.ok) {
        router.push("/login");
        return;
      }
      const data = await res.json();
      setUser(data.user);
    } catch (e) {
      router.push("/login");
    }
  };

  // Fetch Positions, Trades, Alerts, Notifications
  const fetchDashboardData = async () => {
    try {
      const res = await fetch("/api/positions");
      if (res.ok) {
        const data = await res.json();
        setPositions(data.positions || []);
        setTrades(data.trades || []);
        setAlerts(data.alerts || []);
        setNotifications(data.notifications || []);
      }
    } catch (e) {
      console.error("Dashboard fetch error", e);
    }
  };

  // Live prices poller
  useEffect(() => {
    fetchUser();
    fetchDashboardData();

    const fetchPrices = async () => {
      try {
        const res = await fetch("/api/prices");
        if (res.ok) {
          const data = await res.json();
          if (data.prices) {
            setPrices(data.prices);
          }
        }
      } catch (err) {
        console.error("Pricing API error", err);
      }
    };

    const interval = setInterval(() => {
      fetchPrices();
      // Periodically refresh states to show Filled orders / triggered Alerts
      fetchDashboardData();
      fetchUser();
    }, 2000);

    return () => clearInterval(interval);
  }, [selectedAsset]);

  // Reset demo balance
  const handleResetBalance = async () => {
    if (!confirm("Are you sure you want to reset your virtual balance back to $10,000.00? This will not close open positions.")) return;
    try {
      const res = await fetch("/api/auth/me", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Logout
  const handleLogout = async () => {
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (res.ok) {
        router.push("/");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Place Order
  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setTradeError("");
    setTradeSuccess("");
    setTradeLoading(true);

    try {
      const res = await fetch("/api/trade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          asset: selectedAsset,
          side: orderSide,
          type: orderType,
          amount,
          limitPrice: orderType === "LIMIT" ? limitPrice : undefined,
          stopLoss: stopLoss || undefined,
          takeProfit: takeProfit || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Order placement failed");
      }

      setTradeSuccess(`Order successfully placed!`);
      setAmount("0.1");
      setLimitPrice("");
      setStopLoss("");
      setTakeProfit("");
      
      // Refresh balance and list
      fetchUser();
      fetchDashboardData();
    } catch (err: any) {
      setTradeError(err.message || "An unexpected error occurred.");
    } finally {
      setTradeLoading(false);
    }
  };

  // Close active position or cancel pending limit order
  const handlePositionAction = async (id: string, action: "close" | "cancel") => {
    try {
      const res = await fetch("/api/positions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ positionId: id, action }),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error || "Failed to complete action");
        return;
      }

      fetchUser();
      fetchDashboardData();
    } catch (e) {
      console.error(e);
    }
  };

  // Create Price Alert
  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertPrice) return;

    try {
      const res = await fetch("/api/prices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_alert",
          asset: selectedAsset,
          targetPrice: alertPrice,
          direction: alertDirection,
        }),
      });

      if (res.ok) {
        setAlertPrice("");
        fetchDashboardData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Delete Alert
  const handleDeleteAlert = async (id: string) => {
    try {
      const res = await fetch("/api/prices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "delete_alert",
          id,
        }),
      });

      if (res.ok) {
        fetchDashboardData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const currentPrice = prices[selectedAsset]?.price || 0;
  const isUp = prices[selectedAsset]?.change24h >= 0;

  // Mock Order Book Generation relative to current asset price
  const bids = [
    { price: currentPrice * 0.9998, size: 0.45 },
    { price: currentPrice * 0.9995, size: 1.22 },
    { price: currentPrice * 0.9992, size: 0.85 },
    { price: currentPrice * 0.9990, size: 2.15 },
    { price: currentPrice * 0.9985, size: 4.50 },
  ];

  const asks = [
    { price: currentPrice * 1.0002, size: 0.12 },
    { price: currentPrice * 1.0005, size: 0.98 },
    { price: currentPrice * 1.0008, size: 1.54 },
    { price: currentPrice * 1.0010, size: 3.20 },
    { price: currentPrice * 1.0015, size: 1.88 },
  ];

  return (
    <div style={{
      minHeight: "100vh",
      background: "var(--bg-main)",
      color: "var(--text-primary)",
      fontFamily: "var(--font-sans)",
      display: "flex",
      flexDirection: "column"
    }}>
      {/* Header Bar */}
      <header style={{
        background: "var(--bg-navbar)",
        borderBottom: "1px solid var(--border-color)",
        padding: "var(--spacing-sm) var(--spacing-lg)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "var(--spacing-md)"
      }}>
        {/* Left branding & Asset selector */}
        <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-lg)", flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)" }}>
            <TrendingUp style={{ color: "var(--color-warning)", width: 24, height: 24 }} />
            <span style={{ fontSize: "1.1rem", fontWeight: 800 }}>Apex<span style={{ color: "var(--color-warning)" }}>Trader</span></span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)" }}>
            <select 
              value={selectedAsset} 
              onChange={(e) => {
                setSelectedAsset(e.target.value as any);
                setAmount(e.target.value === "BTC" ? "0.1" : e.target.value === "ETH" ? "1.0" : "10");
              }}
              style={{
                background: "var(--bg-input)",
                border: "1px solid var(--border-color)",
                color: "var(--text-primary)",
                padding: "4px 10px",
                borderRadius: "var(--radius-sm)",
                fontWeight: "bold",
                outline: "none"
              }}
            >
              <option value="BTC">BTC / USD</option>
              <option value="ETH">ETH / USD</option>
              <option value="SOL">SOL / USD</option>
            </select>

            {/* Price Stats */}
            <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-md)", marginLeft: "var(--spacing-sm)" }}>
              <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: "1.1rem" }}>
                ${currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
              <span style={{
                color: isUp ? "var(--color-success)" : "var(--color-danger)",
                fontSize: "0.85rem",
                fontWeight: 600,
                display: "flex",
                alignItems: "center"
              }}>
                {isUp ? <ArrowUpRight style={{ width: 14, height: 14 }} /> : <ArrowDownRight style={{ width: 14, height: 14 }} />}
                {isUp ? "+" : ""}{prices[selectedAsset]?.change24h}%
              </span>
            </div>
          </div>
        </div>

        {/* Right user balance details */}
        <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-lg)" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>Demo Balance</span>
            <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)" }}>
              <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, color: "var(--color-warning)", fontSize: "1.15rem" }}>
                ${user?.demoBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
              <button 
                onClick={handleResetBalance}
                title="Reset balance to $10,000.00"
                style={{
                  background: "transparent",
                  border: "none",
                  color: "var(--text-secondary)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center"
                }}
              >
                <RefreshCw style={{ width: 14, height: 14 }} className="hover:text-primary" />
              </button>
            </div>
          </div>

          <div style={{ width: "1px", height: "30px", background: "var(--border-color)" }}></div>

          <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-sm)" }}>
            <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)", fontWeight: 500 }}>{user?.email}</span>
            <button 
              onClick={handleLogout}
              className="btn btn-secondary btn-sm"
              style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)" }}
            >
              <LogOut style={{ width: 14, height: 14 }} />
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Terminal Workspace Layout */}
      <div style={{
        flex: 1,
        display: "grid",
        gridTemplateColumns: "1fr 260px 320px",
        gap: "1px",
        background: "var(--border-color)",
        overflow: "hidden"
      }}>
        {/* Left Column: Chart & Terminal Info */}
        <div style={{ display: "flex", flexDirection: "column", background: "var(--bg-main)", overflowY: "auto" }}>
          {/* Candlestick Chart Window */}
          <div style={{ padding: "var(--spacing-md)", borderBottom: "1px solid var(--border-color)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "var(--spacing-sm)" }}>
              <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-secondary)" }}>
                Live Candlestick (1m updates)
              </span>
              <div style={{ display: "flex", gap: "4px" }}>
                <span style={{ background: "var(--bg-input)", fontSize: "0.75rem", padding: "2px 6px", borderRadius: "2px", fontWeight: "bold" }}>1M</span>
                <span style={{ color: "var(--text-muted)", fontSize: "0.75rem", padding: "2px 6px" }}>5M</span>
                <span style={{ color: "var(--text-muted)", fontSize: "0.75rem", padding: "2px 6px" }}>1H</span>
              </div>
            </div>
            <div ref={chartContainerRef} style={{ width: "100%", borderRadius: "var(--radius-md)", overflow: "hidden", minHeight: "380px" }}></div>
          </div>

          {/* Lower Terminal Tabs (Positions, History, Notifications) */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            <div style={{
              display: "flex",
              borderBottom: "1px solid var(--border-color)",
              background: "var(--bg-sidebar)"
            }}>
              <button 
                onClick={() => setActiveTab("positions")}
                style={{
                  padding: "12px 24px",
                  background: activeTab === "positions" ? "var(--bg-main)" : "transparent",
                  color: activeTab === "positions" ? "var(--color-warning)" : "var(--text-secondary)",
                  border: "none",
                  borderBottom: activeTab === "positions" ? "2px solid var(--color-warning)" : "none",
                  cursor: "pointer",
                  fontSize: "0.85rem",
                  fontWeight: 600
                }}
              >
                Open Positions & Limit Orders ({positions.length})
              </button>
              <button 
                onClick={() => setActiveTab("history")}
                style={{
                  padding: "12px 24px",
                  background: activeTab === "history" ? "var(--bg-main)" : "transparent",
                  color: activeTab === "history" ? "var(--color-warning)" : "var(--text-secondary)",
                  border: "none",
                  borderBottom: activeTab === "history" ? "2px solid var(--color-warning)" : "none",
                  cursor: "pointer",
                  fontSize: "0.85rem",
                  fontWeight: 600
                }}
              >
                Trade History ({trades.length})
              </button>
              <button 
                onClick={() => setActiveTab("notifications")}
                style={{
                  padding: "12px 24px",
                  background: activeTab === "notifications" ? "var(--bg-main)" : "transparent",
                  color: activeTab === "notifications" ? "var(--color-warning)" : "var(--text-secondary)",
                  border: "none",
                  borderBottom: activeTab === "notifications" ? "2px solid var(--color-warning)" : "none",
                  cursor: "pointer",
                  fontSize: "0.85rem",
                  fontWeight: 600
                }}
              >
                System Notifications ({notifications.filter(n => !n.isRead).length as number || 0})
              </button>
            </div>

            <div style={{ padding: "var(--spacing-md)", flex: 1 }}>
              {activeTab === "positions" && (
                <div style={{ overflowX: "auto" }}>
                  {positions.length === 0 ? (
                    <div style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)", fontSize: "0.9rem" }}>
                      No active positions or pending limit orders. Use the panel on the right to open a position.
                    </div>
                  ) : (
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
                      <thead>
                        <tr style={{ borderBottom: "1px solid var(--border-color)", color: "var(--text-secondary)", textAlign: "left" }}>
                          <th style={{ padding: "8px" }}>Asset</th>
                          <th style={{ padding: "8px" }}>Type</th>
                          <th style={{ padding: "8px" }}>Side</th>
                          <th style={{ padding: "8px" }}>Amount</th>
                          <th style={{ padding: "8px" }}>Entry Price</th>
                          <th style={{ padding: "8px" }}>Current Price</th>
                          <th style={{ padding: "8px" }}>Limits (SL / TP)</th>
                          <th style={{ padding: "8px", textAlign: "right" }}>Unrealized P&L</th>
                          <th style={{ padding: "8px", textAlign: "right" }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {positions.map((pos) => {
                          const assetPrice = prices[pos.asset]?.price || 0;
                          const isBuy = pos.side === "BUY";
                          
                          // Calculate P&L for open positions
                          let pnl = 0;
                          if (pos.status === "OPEN") {
                            pnl = isBuy ? (assetPrice - pos.entryPrice) * pos.amount : (pos.entryPrice - assetPrice) * pos.amount;
                          }

                          return (
                            <tr key={pos.id} style={{ borderBottom: "1px solid var(--border-color)" }}>
                              <td style={{ padding: "8px", fontWeight: "bold" }}>{pos.asset}</td>
                              <td style={{ padding: "8px" }}>
                                <span style={{
                                  background: pos.type === "LIMIT" ? "rgba(45, 236, 255, 0.1)" : "rgba(255,255,255,0.05)",
                                  padding: "2px 4px",
                                  borderRadius: "2px",
                                  fontSize: "0.75rem"
                                }}>{pos.type}</span>
                              </td>
                              <td style={{ padding: "8px", color: pos.side === "BUY" ? "var(--color-success)" : "var(--color-danger)", fontWeight: "bold" }}>
                                {pos.side}
                              </td>
                              <td style={{ padding: "8px", fontFamily: "var(--font-mono)" }}>{pos.amount}</td>
                              <td style={{ padding: "8px", fontFamily: "var(--font-mono)" }}>
                                {pos.status === "PENDING" ? `Limit: $${pos.limitPrice}` : `$${pos.entryPrice}`}
                              </td>
                              <td style={{ padding: "8px", fontFamily: "var(--font-mono)" }}>
                                ${assetPrice}
                              </td>
                              <td style={{ padding: "8px", color: "var(--text-secondary)" }}>
                                {pos.stopLoss ? `SL: $${pos.stopLoss}` : ""} {pos.takeProfit ? ` | TP: $${pos.takeProfit}` : ""}
                              </td>
                              <td style={{ 
                                padding: "8px", 
                                textAlign: "right", 
                                fontFamily: "var(--font-mono)", 
                                fontWeight: "bold",
                                color: pos.status === "PENDING" ? "var(--text-muted)" : (pnl >= 0 ? "var(--color-success)" : "var(--color-danger)")
                              }}>
                                {pos.status === "PENDING" ? "PENDING FILL" : `$${pnl.toFixed(2)}`}
                              </td>
                              <td style={{ padding: "8px", textAlign: "right" }}>
                                {pos.status === "OPEN" ? (
                                  <button 
                                    onClick={() => handlePositionAction(pos.id, "close")}
                                    className="btn btn-danger btn-sm"
                                    style={{ padding: "2px 8px" }}
                                  >
                                    Close
                                  </button>
                                ) : (
                                  <button 
                                    onClick={() => handlePositionAction(pos.id, "cancel")}
                                    className="btn btn-secondary btn-sm"
                                    style={{ padding: "2px 8px" }}
                                  >
                                    Cancel
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {activeTab === "history" && (
                <div style={{ overflowX: "auto" }}>
                  {trades.length === 0 ? (
                    <div style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)", fontSize: "0.9rem" }}>
                      No trades settled yet. Close an active position to see history here.
                    </div>
                  ) : (
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
                      <thead>
                        <tr style={{ borderBottom: "1px solid var(--border-color)", color: "var(--text-secondary)", textAlign: "left" }}>
                          <th style={{ padding: "8px" }}>Closed At</th>
                          <th style={{ padding: "8px" }}>Asset</th>
                          <th style={{ padding: "8px" }}>Side</th>
                          <th style={{ padding: "8px" }}>Amount</th>
                          <th style={{ padding: "8px" }}>Entry</th>
                          <th style={{ padding: "8px" }}>Exit</th>
                          <th style={{ padding: "8px", textAlign: "right" }}>Realized P&L</th>
                        </tr>
                      </thead>
                      <tbody>
                        {trades.map((trade) => (
                          <tr key={trade.id} style={{ borderBottom: "1px solid var(--border-color)" }}>
                            <td style={{ padding: "8px", color: "var(--text-secondary)" }}>
                              {new Date(trade.closedAt).toLocaleTimeString()}
                            </td>
                            <td style={{ padding: "8px", fontWeight: "bold" }}>{trade.asset}</td>
                            <td style={{ padding: "8px", color: trade.side === "BUY" ? "var(--color-success)" : "var(--color-danger)" }}>
                              {trade.side}
                            </td>
                            <td style={{ padding: "8px", fontFamily: "var(--font-mono)" }}>{trade.amount}</td>
                            <td style={{ padding: "8px", fontFamily: "var(--font-mono)" }}>${trade.entryPrice}</td>
                            <td style={{ padding: "8px", fontFamily: "var(--font-mono)" }}>${trade.exitPrice}</td>
                            <td style={{ 
                              padding: "8px", 
                              textAlign: "right", 
                              fontFamily: "var(--font-mono)", 
                              fontWeight: "bold",
                              color: trade.pnl >= 0 ? "var(--color-success)" : "var(--color-danger)"
                            }}>
                              ${trade.pnl.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {activeTab === "notifications" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-xs)" }}>
                  {notifications.length === 0 ? (
                    <div style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)", fontSize: "0.9rem" }}>
                      No notifications or alert history.
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <div key={notif.id} style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "var(--spacing-sm)",
                        background: notif.type === "SUCCESS" ? "var(--color-success-bg)" : "rgba(255,255,255,0.02)",
                        border: `1px solid ${notif.type === "SUCCESS" ? "var(--color-success)" : "var(--border-color)"}`,
                        padding: "8px 12px",
                        borderRadius: "var(--radius-sm)",
                        fontSize: "0.85rem",
                        color: "var(--text-primary)"
                      }}>
                        <div style={{ flex: 1 }}>{notif.message}</div>
                        <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                          {new Date(notif.createdAt).toLocaleTimeString()}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Middle Column: Live Order Book */}
        <div style={{ background: "var(--bg-sidebar)", display: "flex", flexDirection: "column", padding: "var(--spacing-sm)" }}>
          <h3 style={{ fontSize: "0.85rem", fontWeight: 700, borderBottom: "1px solid var(--border-color)", paddingBottom: "var(--spacing-xs)", marginBottom: "var(--spacing-sm)" }}>
            Order Book
          </h3>

          {/* Asks (Sell Orders) */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column-reverse", justifyContent: "flex-end", gap: "2px" }}>
            <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>Asks (Red)</span>
            {asks.map((ask, index) => (
              <div key={index} style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "0.8rem",
                fontFamily: "var(--font-mono)",
                padding: "2px 4px",
                position: "relative"
              }}>
                <span style={{ color: "var(--color-danger)" }}>${ask.price.toFixed(2)}</span>
                <span style={{ color: "var(--text-secondary)" }}>{ask.size.toFixed(2)}</span>
              </div>
            ))}
          </div>

          {/* Middle Spread Badge */}
          <div style={{
            margin: "8px 0",
            padding: "6px",
            background: "rgba(240, 185, 11, 0.05)",
            border: "1px solid rgba(240, 185, 11, 0.15)",
            borderRadius: "4px",
            textAlign: "center",
            fontFamily: "var(--font-mono)",
            fontSize: "0.9rem",
            fontWeight: "bold"
          }}>
            Spread: ${(currentPrice * 0.0004).toFixed(2)} (0.04%)
          </div>

          {/* Bids (Buy Orders) */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "2px" }}>
            <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>Bids (Green)</span>
            {bids.map((bid, index) => (
              <div key={index} style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "0.8rem",
                fontFamily: "var(--font-mono)",
                padding: "2px 4px"
              }}>
                <span style={{ color: "var(--color-success)" }}>${bid.price.toFixed(2)}</span>
                <span style={{ color: "var(--text-secondary)" }}>{bid.size.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Order Forms & Alerts */}
        <div style={{ background: "var(--bg-main)", display: "flex", flexDirection: "column", padding: "var(--spacing-md)", overflowY: "auto" }}>
          {/* Order Side Selector */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "var(--spacing-sm)",
            marginBottom: "var(--spacing-md)"
          }}>
            <button
              onClick={() => setOrderSide("BUY")}
              style={{
                padding: "8px 0",
                borderRadius: "var(--radius-md)",
                border: "none",
                fontWeight: 700,
                cursor: "pointer",
                background: orderSide === "BUY" ? "var(--color-success)" : "rgba(14, 203, 129, 0.1)",
                color: orderSide === "BUY" ? "white" : "var(--color-success)"
              }}
            >
              BUY
            </button>
            <button
              onClick={() => setOrderSide("SELL")}
              style={{
                padding: "8px 0",
                borderRadius: "var(--radius-md)",
                border: "none",
                fontWeight: 700,
                cursor: "pointer",
                background: orderSide === "SELL" ? "var(--color-danger)" : "rgba(246, 70, 93, 0.1)",
                color: orderSide === "SELL" ? "white" : "var(--color-danger)"
              }}
            >
              SELL
            </button>
          </div>

          {/* Trade State Feedback messages */}
          {tradeError && (
            <div style={{
              background: "var(--color-danger-bg)",
              border: "1px solid var(--color-danger)",
              color: "var(--color-danger)",
              padding: "var(--spacing-sm)",
              borderRadius: "var(--radius-md)",
              fontSize: "0.8rem",
              marginBottom: "var(--spacing-md)"
            }}>
              {tradeError}
            </div>
          )}

          {tradeSuccess && (
            <div style={{
              background: "var(--color-success-bg)",
              border: "1px solid var(--color-success)",
              color: "var(--color-success)",
              padding: "var(--spacing-sm)",
              borderRadius: "var(--radius-md)",
              fontSize: "0.8rem",
              marginBottom: "var(--spacing-md)"
            }}>
              {tradeSuccess}
            </div>
          )}

          {/* Order Placement Form */}
          <form onSubmit={handlePlaceOrder}>
            {/* Order Type Tabs */}
            <div style={{ display: "flex", gap: "var(--spacing-md)", marginBottom: "var(--spacing-md)" }}>
              <button
                type="button"
                onClick={() => setOrderType("MARKET")}
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  color: orderType === "MARKET" ? "var(--color-warning)" : "var(--text-secondary)",
                  borderBottom: orderType === "MARKET" ? "2px solid var(--color-warning)" : "none",
                  paddingBottom: "4px",
                  fontSize: "0.85rem",
                  fontWeight: 600
                }}
              >
                Market Order
              </button>
              <button
                type="button"
                onClick={() => setOrderType("LIMIT")}
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  color: orderType === "LIMIT" ? "var(--color-warning)" : "var(--text-secondary)",
                  borderBottom: orderType === "LIMIT" ? "2px solid var(--color-warning)" : "none",
                  paddingBottom: "4px",
                  fontSize: "0.85rem",
                  fontWeight: 600
                }}
              >
                Limit Order
              </button>
            </div>

            {/* Limit Price Input */}
            {orderType === "LIMIT" && (
              <div className="input-group">
                <label className="input-label">Limit Price (USD)</label>
                <input
                  type="number"
                  className="input-field"
                  placeholder={currentPrice.toString()}
                  value={limitPrice}
                  onChange={(e) => setLimitPrice(e.target.value)}
                  step="0.01"
                  required
                />
              </div>
            )}

            {/* Amount Input */}
            <div className="input-group">
              <label className="input-label">Amount ({selectedAsset})</label>
              <input
                type="number"
                className="input-field"
                placeholder="0.1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                step="0.0001"
                min="0.0001"
                required
              />
            </div>

            {/* Risk Control Section Accordion */}
            <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: "var(--spacing-md)", marginTop: "var(--spacing-md)" }}>
              <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--text-secondary)" }}>
                Risk Management (Optional CFDs)
              </span>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--spacing-sm)", marginTop: "8px" }}>
                <div className="input-group">
                  <label className="input-label" style={{ fontSize: "0.75rem" }}>Stop Loss</label>
                  <input
                    type="number"
                    className="input-field"
                    placeholder="SL price"
                    value={stopLoss}
                    onChange={(e) => setStopLoss(e.target.value)}
                    step="0.01"
                  />
                </div>
                <div className="input-group">
                  <label className="input-label" style={{ fontSize: "0.75rem" }}>Take Profit</label>
                  <input
                    type="number"
                    className="input-field"
                    placeholder="TP price"
                    value={takeProfit}
                    onChange={(e) => setTakeProfit(e.target.value)}
                    step="0.01"
                  />
                </div>
              </div>
            </div>

            {/* Dynamic Cost Calculator */}
            <div style={{
              background: "var(--bg-input)",
              padding: "10px",
              borderRadius: "var(--radius-sm)",
              margin: "12px 0",
              fontSize: "0.8rem",
              display: "flex",
              justifyContent: "space-between",
              fontFamily: "var(--font-mono)"
            }}>
              <span>Est. Order Value:</span>
              <span style={{ fontWeight: "bold" }}>
                ${(parseFloat(amount || "0") * (orderType === "LIMIT" && limitPrice ? parseFloat(limitPrice) : currentPrice)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="btn btn-primary"
              disabled={tradeLoading}
              style={{
                width: "100%",
                background: orderSide === "BUY" ? "var(--color-success)" : "var(--color-danger)",
                color: "white",
                fontWeight: "bold",
                border: "none",
                padding: "10px",
                cursor: "pointer"
              }}
            >
              {tradeLoading ? "Executing..." : `${orderSide} ${selectedAsset}`}
            </button>
          </form>

          {/* Price Alerts Widget */}
          <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: "var(--spacing-md)", marginTop: "var(--spacing-xl)" }}>
            <h4 style={{ fontSize: "0.85rem", fontWeight: 700, marginBottom: "var(--spacing-sm)", display: "flex", alignItems: "center", gap: "4px" }}>
              <Bell style={{ width: 16, height: 16, color: "var(--color-warning)" }} />
              Create Price Alert
            </h4>
            <form onSubmit={handleCreateAlert} style={{ display: "flex", gap: "4px" }}>
              <select
                value={alertDirection}
                onChange={(e) => setAlertDirection(e.target.value as any)}
                style={{
                  background: "var(--bg-input)",
                  border: "1px solid var(--border-color)",
                  color: "var(--text-primary)",
                  padding: "4px",
                  borderRadius: "var(--radius-sm)",
                  fontSize: "0.85rem"
                }}
              >
                <option value="ABOVE">≥</option>
                <option value="BELOW">≤</option>
              </select>
              <input
                type="number"
                placeholder={`Target ($)`}
                className="input-field"
                value={alertPrice}
                onChange={(e) => setAlertPrice(e.target.value)}
                style={{ padding: "4px 8px", fontSize: "0.85rem", flex: 1 }}
                required
              />
              <button
                type="submit"
                className="btn btn-primary"
                style={{ padding: "0 12px", background: "var(--color-warning)", color: "#000", border: "none" }}
              >
                <Plus style={{ width: 16, height: 16 }} />
              </button>
            </form>

            {/* Active alerts List */}
            <div style={{ marginTop: "12px", display: "flex", flexDirection: "column", gap: "4px" }}>
              <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)", fontWeight: 600 }}>Active Alerts:</span>
              {alerts.length === 0 ? (
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>No active alerts.</span>
              ) : (
                alerts.map((alert) => (
                  <div key={alert.id} style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    background: "rgba(255,255,255,0.02)",
                    padding: "4px 8px",
                    borderRadius: "2px",
                    fontSize: "0.8rem",
                    border: "1px solid rgba(255,255,255,0.05)"
                  }}>
                    <span>
                      {alert.asset} {alert.direction === "ABOVE" ? "≥" : "≤"} ${alert.targetPrice}
                    </span>
                    <button
                      onClick={() => handleDeleteAlert(alert.id)}
                      style={{ background: "transparent", border: "none", color: "var(--color-danger)", cursor: "pointer" }}
                    >
                      <Trash2 style={{ width: 14, height: 14 }} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
