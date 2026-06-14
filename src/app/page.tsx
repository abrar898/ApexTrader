"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { 
  TrendingUp, 
  Shield, 
  BarChart3, 
  Bell, 
  ArrowRight, 
  Check, 
  X, 
  Zap, 
  Globe, 
  Activity, 
  ArrowUpRight, 
  ArrowDownRight, 
  ShieldCheck, 
  CheckCircle2,
  DollarSign,
  TrendingDown,
  Info,
  Maximize2
} from "lucide-react";

interface PriceState {
  price: number;
  change24h: number;
  high24h: number;
  low24h: number;
}

interface SimulatedOrder {
  id: string;
  ticker: string;
  type: "BUY" | "SELL";
  orderType: "MARKET" | "LIMIT";
  price: number;
  amount: number;
  time: string;
  status: "EXECUTED" | "PENDING";
  currentPl: number;
}

export default function Home() {
  const [prices, setPrices] = useState<Record<string, PriceState>>({
    BTC: { price: 67240.5, change24h: 2.45, high24h: 68100.0, low24h: 65400.0 },
    ETH: { price: 3485.2, change24h: -1.15, high24h: 3600.0, low24h: 3410.0 },
    SOL: { price: 164.75, change24h: 5.82, high24h: 168.5, low24h: 153.2 },
    EURUSD: { price: 1.0845, change24h: 0.12, high24h: 1.0890, low24h: 1.0810 },
    GOLD: { price: 2342.80, change24h: 0.78, high24h: 2360.0, low24h: 2325.0 },
    SPX: { price: 5277.50, change24h: -0.22, high24h: 5310.0, low24h: 5260.0 }
  });

  const [activeTab, setActiveTab] = useState<"crypto" | "forex" | "commodities">("crypto");
  
  // Interactive Simulator States
  const [simTicker, setSimTicker] = useState<string>("BTC");
  const [simType, setSimType] = useState<"BUY" | "SELL">("BUY");
  const [simOrderType, setSimOrderType] = useState<"MARKET" | "LIMIT">("MARKET");
  const [simLimitPrice, setSimLimitPrice] = useState<string>("67240.5");
  const [simAmount, setSimAmount] = useState<string>("0.1");
  const [simOrders, setSimOrders] = useState<SimulatedOrder[]>([]);
  const [simFeedback, setSimFeedback] = useState<string | null>(null);

  // Sparkline generator helper
  const generateSparkline = (change: number, seed: number) => {
    const points = [];
    let current = 20; // Center inside the 40px height viewBox
    for (let i = 0; i < 12; i++) {
      // Moderate fluctuations using sine wave
      const wave = Math.sin(i * 1.2 + seed) * 8 + Math.cos(i * 2.0) * 3;
      // In SVG: lower Y coordinate means visually higher.
      // So if change >= 0, we subtract value to make it go UP.
      const trend = change >= 0 ? -1.2 : 1.2;
      current += trend + wave * 0.4;
      // Clamp coordinates to range [4, 36] to avoid cutting off at top/bottom border
      const clamped = Math.max(4, Math.min(36, current));
      points.push(`${i * 13.5},${clamped.toFixed(1)}`);
    }
    return points.join(" ");
  };

  // Live prices update
  useEffect(() => {
    const fetchPrices = async () => {
      try {
        const res = await fetch("/api/prices");
        if (res.ok) {
          const data = await res.json();
          if (data.prices) {
            setPrices(prev => ({
              ...prev,
              BTC: data.prices.BTC || prev.BTC,
              ETH: data.prices.ETH || prev.ETH,
              SOL: data.prices.SOL || prev.SOL,
            }));
          }
        }
      } catch (err) {
        // Fallback pricing fluctuations
        setPrices(prev => {
          const updated = { ...prev };
          Object.keys(updated).forEach(k => {
            const currentVal = updated[k];
            const changePercent = (Math.random() - 0.5) * 0.05; // -0.025% to +0.025%
            const newPrice = currentVal.price * (1 + changePercent);
            updated[k] = {
              price: Number(newPrice.toFixed(k === "EURUSD" ? 4 : 2)),
              change24h: Number((currentVal.change24h + changePercent * 10).toFixed(2)),
              high24h: Math.max(currentVal.high24h, newPrice),
              low24h: Math.min(currentVal.low24h, newPrice),
            };
          });
          return updated;
        });
      }
    };

    fetchPrices();
    const interval = setInterval(fetchPrices, 3000);
    return () => clearInterval(interval);
  }, []);

  // Sync simulator price limit when ticker change
  useEffect(() => {
    setSimLimitPrice(prices[simTicker]?.price.toString() || "0");
  }, [simTicker]);

  // Simulated PL fluctuations
  useEffect(() => {
    const plInterval = setInterval(() => {
      setSimOrders(prevOrders => 
        prevOrders.map(order => {
          if (order.status === "PENDING") {
            // Check if limit price met
            const curPrice = prices[order.ticker]?.price;
            if (curPrice && (
              (order.type === "BUY" && curPrice <= order.price) ||
              (order.type === "SELL" && curPrice >= order.price)
            )) {
              return { ...order, status: "EXECUTED" };
            }
            return order;
          }
          
          const currentPrice = prices[order.ticker]?.price || order.price;
          const diff = currentPrice - order.price;
          const pl = order.type === "BUY" 
            ? diff * order.amount 
            : -diff * order.amount;
          return {
            ...order,
            currentPl: Number(pl.toFixed(2))
          };
        })
      );
    }, 1500);

    return () => clearInterval(plInterval);
  }, [prices]);

  const executeSimTrade = (e: React.FormEvent) => {
    e.preventDefault();
    const currentPrice = prices[simTicker]?.price || 100;
    const orderPrice = simOrderType === "MARKET" ? currentPrice : parseFloat(simLimitPrice);
    const amountVal = parseFloat(simAmount);

    if (isNaN(orderPrice) || orderPrice <= 0 || isNaN(amountVal) || amountVal <= 0) {
      setSimFeedback("Invalid trade parameters.");
      return;
    }

    const isPending = simOrderType === "LIMIT" && (
      (simType === "BUY" && currentPrice < orderPrice) ||
      (simType === "SELL" && currentPrice > orderPrice)
    );

    const newOrder: SimulatedOrder = {
      id: Math.random().toString(36).substr(2, 9),
      ticker: simTicker,
      type: simType,
      orderType: simOrderType,
      price: orderPrice,
      amount: amountVal,
      time: new Date().toLocaleTimeString(),
      status: isPending ? "PENDING" : "EXECUTED",
      currentPl: 0
    };

    setSimOrders(prev => [newOrder, ...prev]);
    setSimFeedback(`Simulated ${simType} ${simOrderType} order placed successfully!`);
    setTimeout(() => setSimFeedback(null), 4000);
  };

  const getTickerListByTab = () => {
    if (activeTab === "crypto") return ["BTC", "ETH", "SOL"];
    if (activeTab === "forex") return ["EURUSD", "GOLD"];
    return ["GOLD", "SPX"];
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "var(--bg-main)", color: "var(--text-primary)", position: "relative", overflowX: "hidden" }}>
      {/* Background decoration gradients */}
      <div className="grid-bg" />
      <div style={{
        position: "absolute",
        top: "-10%",
        right: "-5%",
        width: "600px",
        height: "600px",
        background: "radial-gradient(circle, rgba(240, 185, 11, 0.08) 0%, transparent 70%)",
        pointerEvents: "none",
        zIndex: 0
      }} />
      <div style={{
        position: "absolute",
        top: "40%",
        left: "-10%",
        width: "700px",
        height: "700px",
        background: "radial-gradient(circle, rgba(88, 166, 255, 0.05) 0%, transparent 70%)",
        pointerEvents: "none",
        zIndex: 0
      }} />

      {/* Navigation Header */}
      <header className="nav-glass" style={{
        padding: "var(--spacing-md) var(--spacing-xl)",
        position: "sticky",
        top: 0,
        zIndex: 100,
      }}>
        <div className="container" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-sm)" }}>
            <div style={{
              background: "var(--grad-gold)",
              padding: "6px",
              borderRadius: "var(--radius-sm)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}>
              <TrendingUp style={{ color: "#000", width: 22, height: 22 }} />
            </div>
            <span style={{ fontSize: "1.4rem", fontWeight: 800, letterSpacing: "-0.5px" }}>
              Apex<span className="gradient-text-gold">Trader</span>
            </span>
          </div>

          <nav className="nav-links">
            <a href="#dashboard" style={{ fontSize: "0.9rem", color: "var(--text-secondary)", fontWeight: 500 }}>Markets</a>
            <a href="#simulator" style={{ fontSize: "0.9rem", color: "var(--text-secondary)", fontWeight: 500 }}>Mini-Trader</a>
            <a href="#features" style={{ fontSize: "0.9rem", color: "var(--text-secondary)", fontWeight: 500 }}>Features</a>
            <a href="#comparison" style={{ fontSize: "0.9rem", color: "var(--text-secondary)", fontWeight: 500 }}>Why Us</a>
          </nav>

          <div style={{ display: "flex", gap: "var(--spacing-md)", alignItems: "center" }}>
            <Link href="/login" className="btn btn-secondary btn-sm" style={{ border: "1px solid var(--border-color)", borderRadius: "var(--radius-sm)", padding: "0.5rem 1rem", fontSize: "0.85rem" }}>
              Log In
            </Link>
            <Link href="/register" className="btn btn-primary btn-sm" style={{ background: "var(--grad-gold)", color: "#000", border: "none", fontWeight: "700", borderRadius: "var(--radius-sm)", padding: "0.5rem 1.2rem", fontSize: "0.85rem" }}>
              Register
            </Link>
          </div>
        </div>
      </header>

      {/* Marquee Asset Ticker Tape */}
      <section style={{
        background: "rgba(13, 17, 23, 0.5)",
        borderBottom: "1px solid var(--border-color)",
        padding: "0.6rem 0",
        zIndex: 5,
        position: "relative"
      }}>
        <div className="marquee-container">
          <div className="marquee-content">
            {Object.entries(prices).concat(Object.entries(prices)).map(([ticker, data], idx) => {
              const isPositive = data.change24h >= 0;
              return (
                <div key={`${ticker}-${idx}`} style={{ display: "inline-flex", alignItems: "center", gap: "var(--spacing-xs)", fontSize: "0.85rem", padding: "0 10px" }}>
                  <span style={{ fontWeight: 700, color: "var(--text-primary)" }}>{ticker}</span>
                  <span style={{ color: "var(--text-secondary)", fontFamily: "var(--font-mono)" }}>
                    ${data.price.toLocaleString(undefined, { minimumFractionDigits: ticker === "EURUSD" ? 4 : 2 })}
                  </span>
                  <span style={{ 
                    color: isPositive ? "var(--color-success)" : "var(--color-danger)",
                    display: "inline-flex",
                    alignItems: "center",
                    fontWeight: 600
                  }}>
                    {isPositive ? <ArrowUpRight style={{ width: 12, height: 12 }} /> : <ArrowDownRight style={{ width: 12, height: 12 }} />}
                    {isPositive ? "+" : ""}{data.change24h}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Hero Section */}
      <section id="hero" style={{ padding: "var(--spacing-xxxl) 0 var(--spacing-xxl)", position: "relative", zIndex: 10 }}>
        <div className="container hero-grid">
          {/* Left Column: Headline */}
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-md)" }}>
            <div style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "var(--spacing-xs)",
              background: "rgba(240, 185, 11, 0.08)",
              border: "1px solid rgba(240, 185, 11, 0.25)",
              padding: "6px 12px",
              borderRadius: "var(--radius-full)",
              width: "fit-content",
              fontSize: "0.85rem",
              fontWeight: 600,
              color: "var(--color-warning)"
            }}>
              <Zap style={{ width: 14, height: 14 }} />
              Risk-Free CFD & Crypto Practice Simulator
            </div>

            <h1 style={{
              fontSize: "3.6rem",
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: "-1.5px"
            }}>
              Unleash Premium Trading.<br />
              <span className="gradient-text-gold">Zero Financial Risk.</span>
            </h1>

            <p style={{
              fontSize: "1.15rem",
              color: "var(--text-secondary)",
              lineHeight: 1.6,
              maxWidth: "580px",
              margin: "var(--spacing-xs) 0 var(--spacing-sm)"
            }}>
              Trade global derivative CFDs, high-growth cryptocurrencies, and indices with lightning-fast execution simulation. Practice strategy using our professional dashboard widgets without depositing real capital.
            </p>

            <div style={{ display: "flex", gap: "var(--spacing-md)", flexWrap: "wrap" }}>
              <Link href="/register" className="btn btn-primary btn-lg" style={{ background: "var(--grad-gold)", color: "#000", border: "none", fontWeight: "700", display: "inline-flex", alignItems: "center", gap: "10px" }}>
                Start Trading Sandbox <ArrowRight style={{ width: 20, height: 20 }} />
              </Link>
              <a href="#simulator" className="btn btn-secondary btn-lg" style={{ border: "1px solid var(--border-color)", display: "inline-flex", alignItems: "center", gap: "10px" }}>
                Test Terminal Drive
              </a>
            </div>

            {/* Quick trust metrics */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "var(--spacing-md)", marginTop: "var(--spacing-lg)", borderTop: "1px solid var(--border-color)", paddingTop: "var(--spacing-lg)" }}>
              <div>
                <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--text-primary)" }}>0.00%</div>
                <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>Trading Spreads</div>
              </div>
              <div>
                <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--text-primary)" }}>&lt; 15ms</div>
                <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>Sim Execution Speed</div>
              </div>
              <div>
                <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--text-primary)" }}>$10K</div>
                <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>Practice Demo Balance</div>
              </div>
            </div>
          </div>

          {/* Right Column: Hero Visual Showcase */}
          <div className="float-slow" style={{ position: "relative" }}>
            <div className="glass-card" style={{
              padding: "var(--spacing-md)",
              border: "1px solid var(--glass-border)",
              boxShadow: "var(--shadow-xl)",
              borderRadius: "var(--radius-xl)",
              background: "rgba(13, 17, 23, 0.65)"
            }}>
              {/* Virtual Mock Header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-color)", paddingBottom: "var(--spacing-xs)", marginBottom: "var(--spacing-md)" }}>
                <div style={{ display: "flex", gap: "6px" }}>
                  <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#ff5f56" }} />
                  <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#ffbd2e" }} />
                  <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#27c93f" }} />
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", background: "var(--bg-input)", padding: "2px 10px", borderRadius: "var(--radius-full)" }}>
                  webtrader.apexmarkets.com
                </div>
                <Maximize2 style={{ width: 12, height: 12, color: "var(--text-secondary)" }} />
              </div>

              {/* Mock Dashboard */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1.6fr", gap: "var(--spacing-sm)" }}>
                {/* Panel 1 */}
                <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-sm)" }}>
                  <div style={{ background: "rgba(255, 255, 255, 0.02)", border: "1px solid var(--border-color)", padding: "10px", borderRadius: "var(--radius-md)" }}>
                    <div style={{ fontSize: "0.7rem", color: "var(--text-secondary)" }}>BTC/USD Balance</div>
                    <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>$10,240.50</div>
                    <div style={{ fontSize: "0.65rem", color: "var(--color-success)", display: "flex", alignItems: "center", gap: "2px" }}>
                      <ArrowUpRight style={{ width: 10, height: 10 }} /> +2.4% Today
                    </div>
                  </div>
                  <div style={{ background: "rgba(255, 255, 255, 0.02)", border: "1px solid var(--border-color)", padding: "10px", borderRadius: "var(--radius-md)", flex: 1 }}>
                    <div style={{ fontSize: "0.75rem", fontWeight: 600, marginBottom: "4px" }}>Order Book</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: "3px", fontSize: "0.65rem", fontFamily: "var(--font-mono)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", color: "var(--color-danger)" }}><span>67252.0</span><span>0.15</span></div>
                      <div style={{ display: "flex", justifyContent: "space-between", color: "var(--color-danger)" }}><span>67246.5</span><span>0.84</span></div>
                      <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px dashed var(--border-color)", padding: "2px 0", fontWeight: "700" }}><span>67240.5</span><span>Spread</span></div>
                      <div style={{ display: "flex", justifyContent: "space-between", color: "var(--color-success)" }}><span>67232.0</span><span>1.22</span></div>
                      <div style={{ display: "flex", justifyContent: "space-between", color: "var(--color-success)" }}><span>67228.1</span><span>0.59</span></div>
                    </div>
                  </div>
                </div>

                {/* Panel 2 */}
                <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-sm)" }}>
                  <div style={{ background: "rgba(255, 255, 255, 0.02)", border: "1px solid var(--border-color)", padding: "10px", borderRadius: "var(--radius-md)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <span style={{ fontSize: "0.75rem", fontWeight: 700 }}>BTC Live Sparkline</span>
                      <span style={{ fontSize: "0.65rem", color: "var(--color-success)", background: "var(--color-success-bg)", padding: "1px 4px", borderRadius: "2px" }}>+2.45%</span>
                    </div>
                    <svg viewBox="0 0 170 60" style={{ width: "100%", height: "45px" }}>
                      <polyline
                        fill="none"
                        stroke="var(--color-success)"
                        strokeWidth="2.5"
                        points="0,40 15,35 30,42 45,30 60,32 75,20 90,25 105,15 120,18 135,10 150,15 165,5"
                      />
                    </svg>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
                    <button className="btn btn-success" style={{ padding: "8px", fontSize: "0.75rem", borderRadius: "var(--radius-sm)", fontWeight: "600", width: "100%" }}>BUY</button>
                    <button className="btn btn-danger" style={{ padding: "8px", fontSize: "0.75rem", borderRadius: "var(--radius-sm)", fontWeight: "600", width: "100%" }}>SELL</button>
                  </div>
                </div>
              </div>
            </div>

            {/* Absolute floating indicators */}
            <div className="glass-card float-medium" style={{
              position: "absolute",
              bottom: "-25px",
              left: "-30px",
              padding: "10px 15px",
              borderRadius: "var(--radius-md)",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              boxShadow: "var(--shadow-md)",
              border: "1px solid var(--glass-border)",
              zIndex: 20,
              background: "rgba(13, 17, 23, 0.85)"
            }}>
              <ShieldCheck style={{ color: "var(--color-success)", width: 18, height: 18 }} />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-primary)" }}>Fully Regulated Sim</span>
                <span style={{ fontSize: "0.6rem", color: "var(--text-secondary)" }}>0% Risk exposure</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tabbed Asset Dashboard Section */}
      <section id="dashboard" style={{ padding: "var(--spacing-xxl) 0", borderTop: "1px solid var(--border-color)", borderBottom: "1px solid var(--border-color)", background: "rgba(13,17,23,0.2)", position: "relative", zIndex: 10 }}>
        <div className="container">
          <h2 style={{ textAlign: "center", fontSize: "2.2rem", fontWeight: 800, marginBottom: "var(--spacing-xs)" }}>
            Explore Live Markets
          </h2>
          <p style={{ textAlign: "center", color: "var(--text-secondary)", marginBottom: "var(--spacing-xl)" }}>
            Toggle asset types and view real-time market action.
          </p>

          <div style={{ display: "flex", justifyContent: "center", gap: "10px", marginBottom: "var(--spacing-lg)" }}>
            {["crypto", "forex", "commodities"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab as any)}
                style={{
                  padding: "8px 18px",
                  borderRadius: "var(--radius-full)",
                  border: "1px solid " + (activeTab === tab ? "rgba(240, 185, 11, 0.4)" : "var(--border-color)"),
                  background: activeTab === tab ? "rgba(240, 185, 11, 0.08)" : "transparent",
                  color: activeTab === tab ? "var(--color-warning)" : "var(--text-secondary)",
                  fontWeight: 600,
                  fontSize: "0.9rem",
                  cursor: "pointer",
                  textTransform: "capitalize",
                  transition: "all var(--transition-fast)"
                }}
              >
                {tab}
              </button>
            ))}
          </div>

          <div style={{ border: "1px solid var(--border-color)", borderRadius: "var(--radius-lg)", overflow: "hidden", background: "var(--bg-card)" }}>
            <table className="premium-table">
              <thead>
                <tr>
                  <th>Asset</th>
                  <th>Price</th>
                  <th>24h Change</th>
                  <th>24h High</th>
                  <th>24h Low</th>
                  <th style={{ textAlign: "center" }}>Market Trend</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {getTickerListByTab().map((ticker) => {
                  const data = prices[ticker];
                  if (!data) return null;
                  const isPositive = data.change24h >= 0;
                  return (
                    <tr key={ticker}>
                      <td style={{ fontWeight: 700 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span>{ticker}</span>
                          <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", background: "var(--bg-input)", padding: "2px 6px", borderRadius: "3px" }}>USD</span>
                        </div>
                      </td>
                      <td style={{ fontFamily: "var(--font-mono)", fontWeight: 600 }}>
                        ${data.price.toLocaleString(undefined, { minimumFractionDigits: ticker === "EURUSD" ? 4 : 2 })}
                      </td>
                      <td style={{ 
                        color: isPositive ? "var(--color-success)" : "var(--color-danger)", 
                        fontWeight: 700,
                        fontFamily: "var(--font-mono)"
                      }}>
                        {isPositive ? "+" : ""}{data.change24h}%
                      </td>
                      <td style={{ fontFamily: "var(--font-mono)", color: "var(--text-secondary)", fontSize: "0.85rem" }}>
                        ${data.high24h.toLocaleString(undefined, { minimumFractionDigits: ticker === "EURUSD" ? 4 : 2 })}
                      </td>
                      <td style={{ fontFamily: "var(--font-mono)", color: "var(--text-secondary)", fontSize: "0.85rem" }}>
                        ${data.low24h.toLocaleString(undefined, { minimumFractionDigits: ticker === "EURUSD" ? 4 : 2 })}
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <svg viewBox="0 0 150 40" style={{ width: "100px", height: "25px", display: "inline-block" }}>
                          <polyline
                            fill="none"
                            stroke={isPositive ? "var(--color-success)" : "var(--color-danger)"}
                            strokeWidth="2"
                            points={generateSparkline(data.change24h, ticker === "BTC" ? 1 : ticker === "ETH" ? 2 : 3)}
                          />
                        </svg>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <button
                          onClick={() => {
                            setSimTicker(ticker);
                            document.getElementById("simulator")?.scrollIntoView({ behavior: "smooth" });
                          }}
                          className="btn btn-secondary btn-sm"
                          style={{
                            borderRadius: "var(--radius-sm)",
                            padding: "6px 12px",
                            fontSize: "0.8rem",
                            border: "1px solid var(--border-color)"
                          }}
                        >
                          Quick Trade
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ApexTrader Mini-Terminal (Test Drive) */}
      <section id="simulator" style={{ padding: "var(--spacing-xxxl) 0", position: "relative", zIndex: 10 }}>
        <div className="container sim-grid">
          {/* Left Panel: Simulation Terminal */}
          <div className="glow-card" style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-md)", background: "rgba(13, 17, 23, 0.75)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h3 style={{ fontSize: "1.5rem", fontWeight: 800 }}>Simulator Terminal</h3>
                <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>Place trades instantly on the live feed.</p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)" }}>
                <span className="pulse-dot" />
                <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--color-success)" }}>FEED LIVE</span>
              </div>
            </div>

            <form onSubmit={executeSimTrade} style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-md)" }}>
              {/* Asset Select */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--spacing-md)" }}>
                <div className="input-group">
                  <label className="input-label">Trading Asset</label>
                  <select 
                    value={simTicker} 
                    onChange={(e) => setSimTicker(e.target.value)}
                    style={{
                      padding: "10px",
                      borderRadius: "var(--radius-md)",
                      background: "var(--bg-input)",
                      border: "1px solid var(--border-color)",
                      color: "var(--text-primary)",
                      outline: "none"
                    }}
                  >
                    <option value="BTC">BTC (Bitcoin)</option>
                    <option value="ETH">ETH (Ethereum)</option>
                    <option value="SOL">SOL (Solana)</option>
                    <option value="EURUSD">EUR/USD (Forex)</option>
                    <option value="GOLD">GOLD (Commodity)</option>
                    <option value="SPX">S&P 500 (Index)</option>
                  </select>
                </div>

                <div className="input-group">
                  <label className="input-label">Order Type</label>
                  <div style={{ display: "flex", background: "var(--bg-input)", padding: "2px", borderRadius: "var(--radius-md)", border: "1px solid var(--border-color)" }}>
                    <button
                      type="button"
                      onClick={() => setSimOrderType("MARKET")}
                      style={{
                        flex: 1,
                        padding: "8px",
                        borderRadius: "var(--radius-sm)",
                        background: simOrderType === "MARKET" ? "var(--bg-card)" : "transparent",
                        border: "none",
                        color: simOrderType === "MARKET" ? "var(--text-primary)" : "var(--text-secondary)",
                        fontWeight: 600,
                        fontSize: "0.8rem",
                        cursor: "pointer"
                      }}
                    >
                      Market
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimOrderType("LIMIT")}
                      style={{
                        flex: 1,
                        padding: "8px",
                        borderRadius: "var(--radius-sm)",
                        background: simOrderType === "LIMIT" ? "var(--bg-card)" : "transparent",
                        border: "none",
                        color: simOrderType === "LIMIT" ? "var(--text-primary)" : "var(--text-secondary)",
                        fontWeight: 600,
                        fontSize: "0.8rem",
                        cursor: "pointer"
                      }}
                    >
                      Limit
                    </button>
                  </div>
                </div>
              </div>

              {/* Side (Buy/Sell) Choice */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--spacing-md)" }}>
                <button
                  type="button"
                  onClick={() => setSimType("BUY")}
                  style={{
                    padding: "12px",
                    borderRadius: "var(--radius-md)",
                    background: simType === "BUY" ? "var(--color-success)" : "rgba(57, 211, 83, 0.08)",
                    border: "1px solid " + (simType === "BUY" ? "transparent" : "rgba(57, 211, 83, 0.2)"),
                    color: simType === "BUY" ? "#000" : "var(--color-success)",
                    fontWeight: 700,
                    cursor: "pointer",
                    fontSize: "0.95rem"
                  }}
                >
                  BUY / LONG
                </button>
                <button
                  type="button"
                  onClick={() => setSimType("SELL")}
                  style={{
                    padding: "12px",
                    borderRadius: "var(--radius-md)",
                    background: simType === "SELL" ? "var(--color-danger)" : "rgba(255, 123, 114, 0.08)",
                    border: "1px solid " + (simType === "SELL" ? "transparent" : "rgba(255, 123, 114, 0.2)"),
                    color: simType === "SELL" ? "#fff" : "var(--color-danger)",
                    fontWeight: 700,
                    cursor: "pointer",
                    fontSize: "0.95rem"
                  }}
                >
                  SELL / SHORT
                </button>
              </div>

              {/* Limit Price / Amount Inputs */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--spacing-md)" }}>
                <div className="input-group">
                  <label className="input-label">Trade Price ($)</label>
                  <input
                    type="number"
                    step="any"
                    disabled={simOrderType === "MARKET"}
                    value={simOrderType === "MARKET" ? (prices[simTicker]?.price || "") : simLimitPrice}
                    onChange={(e) => setSimLimitPrice(e.target.value)}
                    className="input-field"
                    style={{ opacity: simOrderType === "MARKET" ? 0.75 : 1 }}
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">Trade Size / Amount</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={simAmount}
                    onChange={(e) => setSimAmount(e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>

              {simFeedback && (
                <div style={{
                  padding: "10px",
                  borderRadius: "var(--radius-md)",
                  background: "var(--color-success-bg)",
                  color: "var(--color-success)",
                  fontSize: "0.85rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px"
                }}>
                  <CheckCircle2 style={{ width: 16, height: 16 }} />
                  {simFeedback}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                style={{
                  background: "var(--grad-gold)",
                  color: "#000",
                  border: "none",
                  fontWeight: 800,
                  padding: "14px",
                  fontSize: "1rem",
                  borderRadius: "var(--radius-md)"
                }}
              >
                Execute Simulated Trade
              </button>
            </form>
          </div>

          {/* Right Panel: Simulated Live Positions & History */}
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-md)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ fontSize: "1.35rem", fontWeight: 700 }}>Your Simulation Activity</h3>
              <button 
                onClick={() => setSimOrders([])} 
                style={{ fontSize: "0.8rem", color: "var(--text-secondary)", background: "transparent", border: "none", cursor: "pointer", textDecoration: "underline" }}
              >
                Reset Trades
              </button>
            </div>

            <div style={{
              flex: 1,
              border: "1px solid var(--border-color)",
              borderRadius: "var(--radius-lg)",
              background: "var(--bg-card)",
              padding: "var(--spacing-md)",
              display: "flex",
              flexDirection: "column",
              gap: "var(--spacing-sm)",
              maxHeight: "350px",
              overflowY: "auto"
            }}>
              {simOrders.length === 0 ? (
                <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", color: "var(--text-muted)", gap: "var(--spacing-xs)", padding: "var(--spacing-xl) 0" }}>
                  <Info style={{ width: 28, height: 28 }} />
                  <span style={{ fontSize: "0.9rem" }}>No active simulated positions.</span>
                  <span style={{ fontSize: "0.75rem" }}>Use the panel on the left to execute a practice order.</span>
                </div>
              ) : (
                simOrders.map((order) => {
                  const isGain = order.currentPl >= 0;
                  return (
                    <div key={order.id} style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "10px 14px",
                      borderRadius: "var(--radius-md)",
                      background: "var(--bg-input)",
                      border: `1px solid ${order.status === "PENDING" ? "var(--color-warning)" : "var(--border-color)"}`
                    }}>
                      <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <span style={{ fontWeight: 700, fontSize: "0.85rem" }}>{order.ticker}</span>
                          <span style={{
                            fontSize: "0.65rem",
                            fontWeight: 700,
                            padding: "1px 4px",
                            borderRadius: "3px",
                            color: order.type === "BUY" ? "var(--color-success)" : "var(--color-danger)",
                            background: order.type === "BUY" ? "var(--color-success-bg)" : "var(--color-danger-bg)"
                          }}>
                            {order.type}
                          </span>
                          <span style={{ fontSize: "0.7rem", color: "var(--text-secondary)" }}>{order.orderType}</span>
                        </div>
                        <div style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                          Qty: {order.amount} @ ${order.price}
                        </div>
                      </div>

                      <div style={{ textAlign: "right" }}>
                        {order.status === "PENDING" ? (
                          <span style={{ fontSize: "0.8rem", color: "var(--color-warning)", fontWeight: 600 }}>PENDING</span>
                        ) : (
                          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                            <span style={{ 
                              fontSize: "0.9rem", 
                              fontWeight: 700, 
                              color: isGain ? "var(--color-success)" : "var(--color-danger)" 
                            }}>
                              {isGain ? "+" : ""}${order.currentPl}
                            </span>
                            <span style={{ fontSize: "0.65rem", color: "var(--text-muted)" }}>P&L (Live)</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div style={{
              background: "rgba(240, 185, 11, 0.05)",
              border: "1px solid rgba(240, 185, 11, 0.15)",
              borderRadius: "var(--radius-lg)",
              padding: "var(--spacing-md)",
              fontSize: "0.85rem",
              color: "var(--text-secondary)",
              lineHeight: 1.5
            }}>
              <strong>How it works:</strong> All simulated trades use real-time market variables. Once executed, the live price feed triggers simulated profit or loss calculations dynamically. Limit orders wait until the market price matches your target threshold before transforming into an active trade position.
            </div>
          </div>
        </div>
      </section>

      {/* Feature grid with custom designs */}
      <section id="features" style={{ padding: "var(--spacing-xxxl) 0", borderTop: "1px solid var(--border-color)", borderBottom: "1px solid var(--border-color)", background: "rgba(13, 17, 23, 0.1)" }}>
        <div className="container">
          <h2 style={{ textAlign: "center", fontSize: "2.2rem", fontWeight: 800, marginBottom: "var(--spacing-xs)" }}>
            Built For Serious Strategy
          </h2>
          <p style={{ textAlign: "center", color: "var(--text-secondary)", marginBottom: "var(--spacing-xxl)" }}>
            Designed to match premium brokerage utilities without capital requirements.
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "var(--spacing-lg)" }}>
            <div className="glow-card" style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-md)" }}>
              <div style={{
                background: "rgba(240, 185, 11, 0.1)",
                color: "var(--color-warning)",
                padding: "10px",
                borderRadius: "var(--radius-md)",
                width: "fit-content"
              }}>
                <BarChart3 style={{ width: 22, height: 22 }} />
              </div>
              <h3 style={{ fontSize: "1.25rem", fontWeight: 700 }}>Real-Time Charts</h3>
              <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>
                Analyze pricing with dynamic charting components. Set customized markers and practice technical analyses.
              </p>
            </div>

            <div className="glow-card" style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-md)" }}>
              <div style={{
                background: "rgba(57, 211, 83, 0.1)",
                color: "var(--color-success)",
                padding: "10px",
                borderRadius: "var(--radius-md)",
                width: "fit-content"
              }}>
                <Shield style={{ width: 22, height: 22 }} />
              </div>
              <h3 style={{ fontSize: "1.25rem", fontWeight: 700 }}>Limit Order Engine</h3>
              <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>
                Simulate risk-management thresholds. Test limit orders, target bounds, and stop-losses cleanly.
              </p>
            </div>

            <div className="glow-card" style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-md)" }}>
              <div style={{
                background: "rgba(88, 166, 255, 0.1)",
                color: "var(--color-primary)",
                padding: "10px",
                borderRadius: "var(--radius-md)",
                width: "fit-content"
              }}>
                <Bell style={{ width: 22, height: 22 }} />
              </div>
              <h3 style={{ fontSize: "1.25rem", fontWeight: 700 }}>Instant Price Alerts</h3>
              <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>
                Establish price alerts and receive real-time notifications on target price shifts instantly.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Onboarding steps (Get started) */}
      <section id="onboarding" style={{ padding: "var(--spacing-xxxl) 0" }}>
        <div className="container">
          <h2 style={{ textAlign: "center", fontSize: "2.2rem", fontWeight: 800, marginBottom: "var(--spacing-xs)" }}>
            Get Trading in 3 Easy Steps
          </h2>
          <p style={{ textAlign: "center", color: "var(--text-secondary)", marginBottom: "var(--spacing-xxl)" }}>
            No credit card, no complex verification paperwork.
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "var(--spacing-xl)", position: "relative" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-sm)", position: "relative" }}>
              <div style={{
                fontSize: "2.5rem",
                fontWeight: 900,
                color: "rgba(240, 185, 11, 0.15)",
                lineHeight: 1
              }}>
                01
              </div>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700 }}>Register Free Account</h3>
              <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>
                Fill out the quick sign-up form and receive your starting $10,000 virtual balance credentials immediately.
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-sm)" }}>
              <div style={{
                fontSize: "2.5rem",
                fontWeight: 900,
                color: "rgba(240, 185, 11, 0.15)",
                lineHeight: 1
              }}>
                02
              </div>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700 }}>Test Strategy Sandbox</h3>
              <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>
                Practice limits, track chart patterns, customize indicator metrics, and monitor simulation P&L.
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-sm)" }}>
              <div style={{
                fontSize: "2.5rem",
                fontWeight: 900,
                color: "rgba(240, 185, 11, 0.15)",
                lineHeight: 1
              }}>
                03
              </div>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700 }}>Master Global Markets</h3>
              <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>
                Sharpen risk discipline and execution execution thresholds to pave your road as a professional trader.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Broker Comparison Table Section */}
      <section id="comparison" style={{ padding: "var(--spacing-xxxl) 0", borderTop: "1px solid var(--border-color)", background: "rgba(13, 17, 23, 0.2)" }}>
        <div className="container">
          <h2 style={{ textAlign: "center", fontSize: "2.2rem", fontWeight: 800, marginBottom: "var(--spacing-xs)" }}>
            ApexMarkets Advantage
          </h2>
          <p style={{ textAlign: "center", color: "var(--text-secondary)", marginBottom: "var(--spacing-xxl)" }}>
            Compare us with traditional brokers and cryptocurrency exchanges.
          </p>

          <div style={{ overflowX: "auto", border: "1px solid var(--border-color)", borderRadius: "var(--radius-lg)", background: "var(--bg-card)" }}>
            <table className="premium-table" style={{ minWidth: "800px" }}>
              <thead>
                <tr>
                  <th>Feature Details</th>
                  <th style={{ color: "var(--color-warning)" }}>ApexMarkets Simulator</th>
                  <th>Standard Exchanges</th>
                  <th>CFD Forex Brokers</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ fontWeight: 600 }}>Upfront Account Setup Fee</td>
                  <td style={{ color: "var(--color-success)", fontWeight: 700 }}>$0 (Free Practice Account)</td>
                  <td>$10 - $200 min deposit</td>
                  <td>$250+ standard deposit</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 600 }}>Standard Spreads & Commission</td>
                  <td style={{ color: "var(--color-success)", fontWeight: 700 }}>0.00% Spread (Zero Fees)</td>
                  <td>0.1% to 0.4% per trade</td>
                  <td>0.5% to 2.5% spreads</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 600 }}>Risk Exposure Parameters</td>
                  <td style={{ color: "var(--color-success)", fontWeight: 700 }}>Zero Risk (Virtual Capital)</td>
                  <td>High Risk (Real Capital)</td>
                  <td>Extreme Risk (High Leverage)</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 600 }}>Live Charting Speed</td>
                  <td>Instant Dynamic updates</td>
                  <td>Standard feeds</td>
                  <td>Delayed ticker rates</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 600 }}>Limit order execution simulation</td>
                  <td>Included</td>
                  <td>Included</td>
                  <td>Varies / Often restricted</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Footer Section */}
      <footer id="footer" style={{
        background: "rgba(13, 17, 23, 0.8)",
        borderTop: "1px solid var(--border-color)",
        padding: "var(--spacing-xxl) 0",
        position: "relative",
        zIndex: 10
      }}>
        <div className="container" style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-lg)", alignItems: "center", textAlign: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-sm)" }}>
            <div style={{
              background: "var(--grad-gold)",
              padding: "6px",
              borderRadius: "var(--radius-sm)",
              display: "flex",
              alignItems: "center"
            }}>
              <TrendingUp style={{ color: "#000", width: 18, height: 18 }} />
            </div>
            <span style={{ fontSize: "1.2rem", fontWeight: 800, letterSpacing: "-0.5px" }}>
              Apex<span className="gradient-text-gold">Markets</span>
            </span>
          </div>

          <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", maxWidth: "800px", lineHeight: 1.6 }}>
            © 2026 ApexMarkets. All rights reserved. <br />
            <strong>Disclaimer:</strong> This is a virtual crypto sandbox simulation environment. All trade operations, balances, indices, prices, and profit/loss simulations are entirely mock variables and for practice and evaluation usage only. No real funds are involved or stored.
          </p>
        </div>
      </footer>
    </div>
  );
}
