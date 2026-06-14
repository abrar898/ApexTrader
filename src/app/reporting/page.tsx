"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardNav } from "@/components/DashboardNav";
import { BarChart3, TrendingUp, TrendingDown, Target, CheckCircle, XCircle, Award, AlertTriangle, FileSpreadsheet } from "lucide-react";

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

interface User {
  email: string;
  demoBalance: number;
  role: string;
}

const ASSET_COLORS: Record<string, string> = {
  BTC: "#f0b90b",
  ETH: "#bc8cff",
  SOL: "#39d353",
};

type Period = "7d" | "30d" | "all";

export default function ReportingPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<Period>("30d");

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    if (!token) { router.replace("/login"); return; }

    Promise.all([
      fetch("/api/auth/me").then((r) => r.json()),
      fetch("/api/positions?status=closed").then((r) => r.json()),
    ])
      .then(([meData, posData]) => {
        if (meData.user) setUser(meData.user);
        const raw: Trade[] = Array.isArray(posData.trades)
          ? posData.trades
          : Array.isArray(posData.positions)
          ? posData.positions.filter((p: any) => p.status === "CLOSED").map((p: any) => ({
              id: p.id,
              asset: p.asset,
              side: p.side,
              amount: p.amount,
              entryPrice: p.entryPrice,
              exitPrice: p.limitPrice ?? p.entryPrice,
              pnl: 0,
              type: p.type,
              closedAt: p.updatedAt ?? p.createdAt,
            }))
          : [];
        setTrades(raw);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [router]);

  const now = Date.now();
  const cutoff: Record<Period, number> = {
    "7d": now - 7 * 86400000,
    "30d": now - 30 * 86400000,
    all: 0,
  };
  const filtered = trades.filter((t) => new Date(t.closedAt).getTime() >= cutoff[period]);

  const totalTrades = filtered.length;
  const winning = filtered.filter((t) => t.pnl > 0);
  const losing = filtered.filter((t) => t.pnl < 0);
  const totalPnl = filtered.reduce((s, t) => s + t.pnl, 0);
  const winRate = totalTrades > 0 ? ((winning.length / totalTrades) * 100).toFixed(1) : "0.0";
  const avgWin = winning.length > 0 ? (winning.reduce((s, t) => s + t.pnl, 0) / winning.length).toFixed(2) : "0.00";
  const avgLoss = losing.length > 0 ? (losing.reduce((s, t) => s + t.pnl, 0) / losing.length).toFixed(2) : "0.00";
  const bestTrade = filtered.reduce((best, t) => (t.pnl > (best?.pnl ?? -Infinity) ? t : best), null as Trade | null);
  const worstTrade = filtered.reduce((worst, t) => (t.pnl < (worst?.pnl ?? Infinity) ? t : worst), null as Trade | null);

  const byAsset = filtered.reduce<Record<string, { count: number; pnl: number }>>((acc, t) => {
    if (!acc[t.asset]) acc[t.asset] = { count: 0, pnl: 0 };
    acc[t.asset].count++;
    acc[t.asset].pnl += t.pnl;
    return acc;
  }, {});

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "var(--bg-main)" }}>
        <div style={{ width: 40, height: 40, border: "3px solid var(--border-color)", borderTopColor: "var(--color-warning)", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
        <p style={{ color: "var(--text-secondary)", marginTop: 16 }}>Loading reports…</p>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-main)", color: "var(--text-primary)", position: "relative", overflowX: "hidden" }}>
      <div className="grid-bg" />
      <div style={{
        position: "absolute",
        top: "-10%",
        left: "-5%",
        width: "600px",
        height: "600px",
        background: "radial-gradient(circle, rgba(57, 211, 83, 0.05) 0%, transparent 70%)",
        pointerEvents: "none",
        zIndex: 0
      }} />

      <DashboardNav user={user} />

      <main className="container" style={{ position: "relative", zIndex: 10, padding: "var(--spacing-xl) 0" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "var(--spacing-xl)" }}>
          <div>
            <h1 style={{ fontSize: "2rem", fontWeight: 800, letterSpacing: "-0.5px" }}>Performance Analytics</h1>
            <p style={{ color: "var(--text-secondary)", marginTop: 4 }}>Deep dive into your historical trading performance</p>
          </div>
          
          <div style={{ display: "flex", background: "rgba(13, 17, 23, 0.6)", border: "1px solid var(--glass-border)", borderRadius: "var(--radius-md)", padding: "4px" }}>
            {(["7d", "30d", "all"] as Period[]).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                style={{
                  padding: "6px 16px",
                  background: period === p ? "var(--color-warning)" : "transparent",
                  color: period === p ? "#000" : "var(--text-secondary)",
                  border: "none",
                  borderRadius: "var(--radius-sm)",
                  cursor: "pointer",
                  fontWeight: period === p ? 700 : 500,
                  fontSize: "0.85rem",
                  transition: "all 0.2s"
                }}
              >
                {p === "all" ? "All Time" : `Last ${p}`}
              </button>
            ))}
          </div>
        </div>

        {/* KPI Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "var(--spacing-md)", marginBottom: "var(--spacing-xl)" }}>
          <KpiCard label="Total Trades" value={totalTrades.toString()} icon={<BarChart3 size={24} />} />
          <KpiCard label="Win Rate" value={`${winRate}%`} icon={<Target size={24} />} positive={parseFloat(winRate) >= 50} />
          <KpiCard
            label="Total P&L"
            value={`${totalPnl >= 0 ? "+" : ""}$${totalPnl.toLocaleString("en-US", { minimumFractionDigits: 2 })}`}
            icon={totalPnl >= 0 ? <TrendingUp size={24} /> : <TrendingDown size={24} />}
            positive={totalPnl > 0}
            negative={totalPnl < 0}
          />
          <KpiCard label="Avg Win" value={`+$${avgWin}`} icon={<CheckCircle size={24} />} positive />
          <KpiCard label="Avg Loss" value={`$${avgLoss}`} icon={<XCircle size={24} />} negative />
          <KpiCard label="Winning Trades" value={winning.length.toString()} icon={<Award size={24} />} positive={winning.length > 0} />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: "var(--spacing-lg)", alignItems: "start" }}>
          {/* Asset Performance */}
          <div className="glass-card" style={{ padding: "var(--spacing-lg)", border: "1px solid var(--glass-border)", background: "rgba(13, 17, 23, 0.65)" }}>
            <h2 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "var(--spacing-md)" }}>Performance by Asset</h2>
            {Object.keys(byAsset).length === 0 ? (
              <EmptyState icon={<BarChart3 size={48} opacity={0.5} />} message="No trade data for this period" />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {Object.entries(byAsset).map(([asset, data]) => (
                  <div key={asset} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "12px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ width: 10, height: 10, borderRadius: "50%", background: ASSET_COLORS[asset] ?? "#58a6ff" }} />
                      <span style={{ fontWeight: 700, color: "var(--text-primary)" }}>{asset}</span>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <p style={{ color: data.pnl >= 0 ? "var(--color-success)" : "var(--color-danger)", fontWeight: 700, fontSize: "0.95rem" }}>
                        {data.pnl >= 0 ? "+" : ""}${data.pnl.toFixed(2)}
                      </p>
                      <p style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>{data.count} trade{data.count !== 1 ? "s" : ""}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Best & Worst Trade */}
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-md)" }}>
            <div className="glass-card" style={{ padding: "var(--spacing-md)", border: "1px solid rgba(57, 211, 83, 0.2)", background: "rgba(13, 17, 23, 0.65)" }}>
              <h2 style={{ fontSize: "1rem", fontWeight: 700, marginBottom: "12px", display: "flex", alignItems: "center", gap: 8, color: "var(--color-success)" }}>
                <Award size={18} /> Best Trade
              </h2>
              {bestTrade ? <TradeHighlight trade={bestTrade} /> : <EmptyState icon={<Award size={32} opacity={0.5} />} message="No trades yet" minimal />}
            </div>
            <div className="glass-card" style={{ padding: "var(--spacing-md)", border: "1px solid rgba(255, 123, 114, 0.2)", background: "rgba(13, 17, 23, 0.65)" }}>
              <h2 style={{ fontSize: "1rem", fontWeight: 700, marginBottom: "12px", display: "flex", alignItems: "center", gap: 8, color: "var(--color-danger)" }}>
                <AlertTriangle size={18} /> Worst Trade
              </h2>
              {worstTrade ? <TradeHighlight trade={worstTrade} /> : <EmptyState icon={<AlertTriangle size={32} opacity={0.5} />} message="No trades yet" minimal />}
            </div>
          </div>
        </div>

        {/* Trade History Table */}
        <div className="glass-card" style={{ padding: "var(--spacing-lg)", border: "1px solid var(--glass-border)", background: "rgba(13, 17, 23, 0.65)", marginTop: "var(--spacing-lg)" }}>
          <h2 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "var(--spacing-md)" }}>Trade History Ledger</h2>
          {filtered.length === 0 ? (
            <EmptyState icon={<FileSpreadsheet size={48} opacity={0.5} />} message="No closed trades in this period" />
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="premium-table" style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left", padding: "12px", borderBottom: "1px solid var(--border-color)", color: "var(--text-muted)", fontSize: "0.75rem", textTransform: "uppercase" }}>Date</th>
                    <th style={{ textAlign: "left", padding: "12px", borderBottom: "1px solid var(--border-color)", color: "var(--text-muted)", fontSize: "0.75rem", textTransform: "uppercase" }}>Asset</th>
                    <th style={{ textAlign: "left", padding: "12px", borderBottom: "1px solid var(--border-color)", color: "var(--text-muted)", fontSize: "0.75rem", textTransform: "uppercase" }}>Side</th>
                    <th style={{ textAlign: "center", padding: "12px", borderBottom: "1px solid var(--border-color)", color: "var(--text-muted)", fontSize: "0.75rem", textTransform: "uppercase" }}>Type</th>
                    <th style={{ textAlign: "right", padding: "12px", borderBottom: "1px solid var(--border-color)", color: "var(--text-muted)", fontSize: "0.75rem", textTransform: "uppercase" }}>Amount</th>
                    <th style={{ textAlign: "right", padding: "12px", borderBottom: "1px solid var(--border-color)", color: "var(--text-muted)", fontSize: "0.75rem", textTransform: "uppercase" }}>Entry / Exit</th>
                    <th style={{ textAlign: "right", padding: "12px", borderBottom: "1px solid var(--border-color)", color: "var(--text-muted)", fontSize: "0.75rem", textTransform: "uppercase" }}>P&L</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.slice().reverse().map((t) => (
                    <tr key={t.id} style={{ transition: "background 0.2s" }}>
                      <td style={{ padding: "12px", borderBottom: "1px solid var(--border-color)", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                        {new Date(t.closedAt).toLocaleDateString()}
                      </td>
                      <td style={{ padding: "12px", borderBottom: "1px solid var(--border-color)", fontWeight: 700 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span style={{ width: 8, height: 8, borderRadius: "50%", background: ASSET_COLORS[t.asset] ?? "#58a6ff" }} />
                          {t.asset}
                        </div>
                      </td>
                      <td style={{ padding: "12px", borderBottom: "1px solid var(--border-color)" }}>
                        <span style={{ padding: "2px 8px", borderRadius: 4, fontSize: "0.75rem", fontWeight: 600, background: t.side === "BUY" ? "var(--color-success-bg)" : "var(--color-danger-bg)", color: t.side === "BUY" ? "var(--color-success)" : "var(--color-danger)" }}>
                          {t.side}
                        </span>
                      </td>
                      <td style={{ padding: "12px", borderBottom: "1px solid var(--border-color)", textAlign: "center", fontSize: "0.8rem", color: "var(--text-secondary)" }}>{t.type}</td>
                      <td style={{ padding: "12px", borderBottom: "1px solid var(--border-color)", textAlign: "right", fontFamily: "var(--font-mono)", fontSize: "0.9rem" }}>{t.amount}</td>
                      <td style={{ padding: "12px", borderBottom: "1px solid var(--border-color)", textAlign: "right", fontFamily: "var(--font-mono)" }}>
                        <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>${t.entryPrice.toLocaleString()}</div>
                        <div>${t.exitPrice.toLocaleString()}</div>
                      </td>
                      <td style={{ padding: "12px", borderBottom: "1px solid var(--border-color)", textAlign: "right", fontFamily: "var(--font-mono)" }}>
                        <div style={{ color: t.pnl >= 0 ? "var(--color-success)" : "var(--color-danger)", fontWeight: 700 }}>
                          {t.pnl >= 0 ? "+" : ""}${t.pnl.toFixed(2)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function KpiCard({ label, value, icon, positive, negative }: {
  label: string; value: string; icon: React.ReactNode; positive?: boolean; negative?: boolean;
}) {
  return (
    <div className="glass-card" style={{ background: "rgba(13, 17, 23, 0.6)", border: "1px solid var(--glass-border)", borderRadius: "var(--radius-md)", padding: "var(--spacing-md)", display: "flex", flexDirection: "column", gap: "8px" }}>
      <div style={{ color: positive ? "var(--color-success)" : negative ? "var(--color-danger)" : "var(--color-warning)" }}>
        {icon}
      </div>
      <div>
        <p style={{ color: "var(--text-muted)", fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>{label}</p>
        <p style={{ fontSize: "1.5rem", fontWeight: 700, color: positive ? "var(--color-success)" : negative ? "var(--color-danger)" : "var(--text-primary)" }}>
          {value}
        </p>
      </div>
    </div>
  );
}

function TradeHighlight({ trade }: { trade: Trade }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>Asset</span>
        <span style={{ fontWeight: 600, color: "var(--text-primary)", display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: ASSET_COLORS[trade.asset] ?? "#58a6ff" }} />
          {trade.asset}
        </span>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>Side</span>
        <span style={{ fontWeight: 600, fontSize: "0.8rem", padding: "1px 6px", borderRadius: 4, background: trade.side === "BUY" ? "var(--color-success-bg)" : "var(--color-danger-bg)", color: trade.side === "BUY" ? "var(--color-success)" : "var(--color-danger)" }}>{trade.side}</span>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>P&L</span>
        <span style={{ fontWeight: 700, fontSize: "1.1rem", color: trade.pnl >= 0 ? "var(--color-success)" : "var(--color-danger)" }}>
          {trade.pnl >= 0 ? "+" : ""}${trade.pnl.toFixed(2)}
        </span>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: 8, marginTop: 4 }}>
        <span style={{ color: "var(--text-secondary)", fontSize: "0.8rem" }}>Date</span>
        <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>{new Date(trade.closedAt).toLocaleDateString()}</span>
      </div>
    </div>
  );
}

function EmptyState({ icon, message, minimal }: { icon: React.ReactNode; message: string; minimal?: boolean }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, padding: minimal ? "20px 0" : "40px 0", color: "var(--text-secondary)" }}>
      {icon}
      <p style={{ fontSize: "0.85rem" }}>{message}</p>
    </div>
  );
}
