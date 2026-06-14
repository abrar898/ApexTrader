"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { DashboardNav } from "@/components/DashboardNav";
import { ArrowUpRight, ArrowDownRight, FolderOpen, PieChart, Activity, Wallet } from "lucide-react";

interface Position {
  id: string;
  asset: string;
  side: string;
  type: string;
  amount: number;
  entryPrice: number;
  limitPrice?: number;
  stopLoss?: number;
  takeProfit?: number;
  status: string;
  createdAt: string;
}

interface User {
  email: string;
  demoBalance: number;
  role: string;
}

const PRICES: Record<string, number> = { BTC: 67420, ETH: 3521, SOL: 178 };

function calcPnl(pos: Position): number {
  const current = PRICES[pos.asset] ?? pos.entryPrice;
  const diff = pos.side === "BUY" ? current - pos.entryPrice : pos.entryPrice - current;
  return +(diff * pos.amount).toFixed(2);
}

function calcPnlPct(pos: Position): number {
  const current = PRICES[pos.asset] ?? pos.entryPrice;
  const diff = pos.side === "BUY" ? current - pos.entryPrice : pos.entryPrice - current;
  return +((diff / pos.entryPrice) * 100).toFixed(2);
}

const ASSET_COLORS: Record<string, string> = {
  BTC: "#f0b90b",
  ETH: "#bc8cff",
  SOL: "#39d353",
};

export default function PortfolioPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [positions, setPositions] = useState<Position[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    if (!token) { router.replace("/login"); return; }

    Promise.all([
      fetch("/api/auth/me").then((r) => r.json()),
      fetch("/api/positions").then((r) => r.json()),
    ])
      .then(([meData, posData]) => {
        if (meData.user) setUser(meData.user);
        if (Array.isArray(posData.positions)) {
          setPositions(posData.positions.filter((p: Position) => p.status === "OPEN"));
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [router]);

  const totalPnl = positions.reduce((sum, p) => sum + calcPnl(p), 0);
  const totalValue = positions.reduce(
    (sum, p) => sum + p.entryPrice * p.amount,
    0
  );

  // Asset breakdown
  const breakdown = Object.entries(
    positions.reduce<Record<string, number>>((acc, p) => {
      acc[p.asset] = (acc[p.asset] ?? 0) + p.entryPrice * p.amount;
      return acc;
    }, {})
  );

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "var(--bg-main)" }}>
        <div style={{ width: 40, height: 40, border: "3px solid var(--border-color)", borderTopColor: "var(--color-warning)", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
        <p style={{ color: "var(--text-secondary)", marginTop: 16 }}>Loading portfolio…</p>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-main)", color: "var(--text-primary)", position: "relative", overflowX: "hidden" }}>
      {/* Background decoration */}
      <div className="grid-bg" />
      <div style={{
        position: "absolute",
        top: "-10%",
        right: "-5%",
        width: "600px",
        height: "600px",
        background: "radial-gradient(circle, rgba(240, 185, 11, 0.05) 0%, transparent 70%)",
        pointerEvents: "none",
        zIndex: 0
      }} />

      <DashboardNav user={user} />

      <main className="container" style={{ position: "relative", zIndex: 10, padding: "var(--spacing-xl) 0" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "var(--spacing-xl)" }}>
          <div>
            <h1 style={{ fontSize: "2rem", fontWeight: 800, letterSpacing: "-0.5px" }}>Portfolio Overview</h1>
            <p style={{ color: "var(--text-secondary)", marginTop: 4 }}>Manage your active positions and account balances</p>
          </div>
          <div>
            <Link href="/trade" className="btn btn-primary" style={{ background: "var(--grad-gold)", color: "#000", border: "none", fontWeight: 700, borderRadius: "var(--radius-sm)" }}>
              + New Trade
            </Link>
          </div>
        </div>

        {/* Summary Cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "var(--spacing-md)", marginBottom: "var(--spacing-xl)" }}>
          <div className="glass-card" style={{ padding: "var(--spacing-md)", display: "flex", alignItems: "center", gap: "var(--spacing-md)", border: "1px solid var(--glass-border)", background: "rgba(13, 17, 23, 0.6)" }}>
            <div style={{ background: "rgba(255,255,255,0.05)", padding: "12px", borderRadius: "12px", color: "var(--text-secondary)" }}>
              <FolderOpen size={24} />
            </div>
            <div>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", marginBottom: 2 }}>Open Positions</p>
              <p style={{ fontSize: "1.4rem", fontWeight: 700 }}>{positions.length}</p>
            </div>
          </div>

          <div className="glass-card" style={{ padding: "var(--spacing-md)", display: "flex", alignItems: "center", gap: "var(--spacing-md)", border: "1px solid var(--glass-border)", background: "rgba(13, 17, 23, 0.6)" }}>
            <div style={{ background: "rgba(255,255,255,0.05)", padding: "12px", borderRadius: "12px", color: "var(--text-secondary)" }}>
              <Activity size={24} />
            </div>
            <div>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", marginBottom: 2 }}>Total Invested</p>
              <p style={{ fontSize: "1.4rem", fontWeight: 700 }}>${totalValue.toLocaleString("en-US", { minimumFractionDigits: 2 })}</p>
            </div>
          </div>

          <div className="glass-card" style={{ padding: "var(--spacing-md)", display: "flex", alignItems: "center", gap: "var(--spacing-md)", border: "1px solid var(--glass-border)", background: "rgba(13, 17, 23, 0.6)" }}>
            <div style={{ background: totalPnl >= 0 ? "rgba(57, 211, 83, 0.1)" : "rgba(255, 123, 114, 0.1)", padding: "12px", borderRadius: "12px", color: totalPnl >= 0 ? "var(--color-success)" : "var(--color-danger)" }}>
              {totalPnl >= 0 ? <ArrowUpRight size={24} /> : <ArrowDownRight size={24} />}
            </div>
            <div>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", marginBottom: 2 }}>Unrealised P&L</p>
              <p style={{ fontSize: "1.4rem", fontWeight: 700, color: totalPnl >= 0 ? "var(--color-success)" : "var(--color-danger)" }}>
                {totalPnl >= 0 ? "+" : ""}${totalPnl.toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>

          <div className="glass-card" style={{ padding: "var(--spacing-md)", display: "flex", alignItems: "center", gap: "var(--spacing-md)", border: "1px solid var(--glass-border)", background: "rgba(13, 17, 23, 0.6)" }}>
            <div style={{ background: "rgba(240, 185, 11, 0.1)", padding: "12px", borderRadius: "12px", color: "var(--color-warning)" }}>
              <Wallet size={24} />
            </div>
            <div>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", marginBottom: 2 }}>Available Balance</p>
              <p style={{ fontSize: "1.4rem", fontWeight: 700 }}>${user?.demoBalance?.toLocaleString("en-US", { minimumFractionDigits: 2 }) ?? "—"}</p>
            </div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: "var(--spacing-lg)", alignItems: "start" }}>
          {/* Positions Table */}
          <div className="glass-card" style={{ padding: "var(--spacing-lg)", border: "1px solid var(--glass-border)", background: "rgba(13, 17, 23, 0.65)" }}>
            <h2 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "var(--spacing-md)" }}>Open Positions</h2>
            {positions.length === 0 ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, padding: "40px 0", color: "var(--text-secondary)" }}>
                <FolderOpen size={48} opacity={0.5} />
                <p>No open positions</p>
                <Link href="/trade" className="btn btn-secondary" style={{ marginTop: 8 }}>Start Trading</Link>
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="premium-table" style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: "left", padding: "12px", borderBottom: "1px solid var(--border-color)", color: "var(--text-muted)", fontSize: "0.75rem", textTransform: "uppercase" }}>Asset</th>
                      <th style={{ textAlign: "left", padding: "12px", borderBottom: "1px solid var(--border-color)", color: "var(--text-muted)", fontSize: "0.75rem", textTransform: "uppercase" }}>Side</th>
                      <th style={{ textAlign: "right", padding: "12px", borderBottom: "1px solid var(--border-color)", color: "var(--text-muted)", fontSize: "0.75rem", textTransform: "uppercase" }}>Amount</th>
                      <th style={{ textAlign: "right", padding: "12px", borderBottom: "1px solid var(--border-color)", color: "var(--text-muted)", fontSize: "0.75rem", textTransform: "uppercase" }}>Entry / Current</th>
                      <th style={{ textAlign: "right", padding: "12px", borderBottom: "1px solid var(--border-color)", color: "var(--text-muted)", fontSize: "0.75rem", textTransform: "uppercase" }}>P&L</th>
                    </tr>
                  </thead>
                  <tbody>
                    {positions.map((p) => {
                      const pnl = calcPnl(p);
                      const pct = calcPnlPct(p);
                      const current = PRICES[p.asset] ?? p.entryPrice;
                      return (
                        <tr key={p.id} style={{ transition: "background 0.2s" }}>
                          <td style={{ padding: "12px", borderBottom: "1px solid var(--border-color)", fontWeight: 700 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <span style={{ width: 8, height: 8, borderRadius: "50%", background: ASSET_COLORS[p.asset] ?? "#58a6ff" }} />
                              {p.asset}
                            </div>
                          </td>
                          <td style={{ padding: "12px", borderBottom: "1px solid var(--border-color)" }}>
                            <span style={{ padding: "2px 8px", borderRadius: 4, fontSize: "0.75rem", fontWeight: 600, background: p.side === "BUY" ? "var(--color-success-bg)" : "var(--color-danger-bg)", color: p.side === "BUY" ? "var(--color-success)" : "var(--color-danger)" }}>
                              {p.side}
                            </span>
                          </td>
                          <td style={{ padding: "12px", borderBottom: "1px solid var(--border-color)", textAlign: "right" }}>{p.amount}</td>
                          <td style={{ padding: "12px", borderBottom: "1px solid var(--border-color)", textAlign: "right", fontFamily: "var(--font-mono)" }}>
                            <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>${p.entryPrice.toLocaleString()}</div>
                            <div>${current.toLocaleString()}</div>
                          </td>
                          <td style={{ padding: "12px", borderBottom: "1px solid var(--border-color)", textAlign: "right", fontFamily: "var(--font-mono)" }}>
                            <div style={{ color: pnl >= 0 ? "var(--color-success)" : "var(--color-danger)", fontWeight: 700 }}>
                              {pnl >= 0 ? "+" : ""}${pnl.toLocaleString()}
                            </div>
                            <div style={{ fontSize: "0.8rem", color: pct >= 0 ? "var(--color-success)" : "var(--color-danger)" }}>
                              {pct >= 0 ? "+" : ""}{pct}%
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Asset Allocation */}
          <div className="glass-card" style={{ padding: "var(--spacing-lg)", border: "1px solid var(--glass-border)", background: "rgba(13, 17, 23, 0.65)" }}>
            <h2 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "var(--spacing-md)" }}>Asset Allocation</h2>
            {breakdown.length === 0 ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, padding: "40px 0", color: "var(--text-secondary)" }}>
                <PieChart size={48} opacity={0.5} />
                <p>No allocation data</p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {breakdown.map(([asset, value]) => {
                  const pct = totalValue > 0 ? (value / totalValue) * 100 : 0;
                  return (
                    <div key={asset}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ width: 8, height: 8, borderRadius: "50%", background: ASSET_COLORS[asset] ?? "#58a6ff" }} />
                          <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>{asset}</span>
                        </span>
                        <span style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>
                          ${value.toLocaleString("en-US", { minimumFractionDigits: 2 })} <span style={{ opacity: 0.5 }}>|</span> {pct.toFixed(1)}%
                        </span>
                      </div>
                      <div style={{ height: 6, background: "rgba(255,255,255,0.05)", borderRadius: 999, overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${pct}%`, background: ASSET_COLORS[asset] ?? "#58a6ff", transition: "width 0.5s ease" }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
