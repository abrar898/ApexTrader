"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { 
  ArrowLeft, 
  Briefcase, 
  Layers, 
  TrendingUp, 
  CheckCircle2, 
  XCircle, 
  FolderOpen, 
  History, 
  DollarSign, 
  Activity, 
  Shield, 
  Award,
  Sparkles,
  Users
} from "lucide-react";

interface Position {
  id: string;
  asset: string;
  side: string;
  type: string;
  amount: number;
  entryPrice: number;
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
  closedAt: string;
}

interface UserDetail {
  id: string;
  email: string;
  role: string;
  verified: boolean;
  demoBalance: number;
  createdAt: string;
  positions: Position[];
  trades: Trade[];
  _count: { positions: number; trades: number };
}

const PRICES: Record<string, number> = { BTC: 67240.5, ETH: 3485.2, SOL: 164.75 };
const ASSET_COLORS: Record<string, string> = { BTC: "#f0b90b", ETH: "#bc8cff", SOL: "#39d353" };

export default function AdminUserDetailPage() {
  const router = useRouter();
  const params = useParams();
  const userId = params.userId as string;

  const [user, setUser] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"positions" | "trades">("positions");

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    if (!token) { router.replace("/login"); return; }

    fetch(`/api/admin/users/${userId}`)
      .then((r) => {
        if (r.status === 403) { router.replace("/"); return null; }
        return r.json();
      })
      .then((data) => {
        if (data?.user) setUser(data.user);
        else if (data?.error) setError(data.error);
      })
      .catch(() => setError("Failed to load user"))
      .finally(() => setLoading(false));
  }, [router, userId]);

  if (loading) {
    return (
      <div style={styles.loadingWrap}>
        <div style={styles.spinner} />
        <p style={{ color: "var(--text-secondary)", marginTop: 16, fontFamily: "var(--font-sans)", fontWeight: 500 }}>
          Auditing Portfolio Ledger…
        </p>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div style={styles.loadingWrap}>
        <XCircle style={{ width: 48, height: 48, color: "var(--color-danger)" }} />
        <p style={{ color: "var(--color-danger)", marginTop: 16, fontWeight: 600 }}>⚠️ {error || "User account not found"}</p>
        <Link href="/admin/users" className="btn btn-secondary btn-sm" style={{ marginTop: 16 }}>
          ← Return to Users
        </Link>
      </div>
    );
  }

  const openPositions = user.positions.filter((p) => p.status === "OPEN");
  const totalPnl = user.trades.reduce((s, t) => s + t.pnl, 0);
  const winRate = user.trades.length > 0
    ? ((user.trades.filter((t) => t.pnl > 0).length / user.trades.length) * 100).toFixed(1)
    : "0.0";

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-main)", color: "var(--text-primary)", position: "relative", overflowX: "hidden", fontFamily: "var(--font-sans)" }}>
      {/* Background decoration grid */}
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

      {/* Nav */}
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

          <nav style={{ display: "flex", gap: "var(--spacing-lg)", alignItems: "center" }}>
            <Link href="/admin" style={{ fontSize: "0.9rem", color: "var(--text-secondary)", fontWeight: 500 }}>Dashboard</Link>
            <Link href="/admin/users" style={{ fontSize: "0.9rem", color: "var(--color-warning)", fontWeight: 600, display: "flex", alignItems: "center", gap: "6px" }}>
              <Users style={{ width: 16, height: 16 }} /> Users
            </Link>
          </nav>

          <Link href="/admin/users" style={{
            fontSize: "0.85rem",
            color: "var(--text-secondary)",
            textDecoration: "none",
            border: "1px solid var(--border-color)",
            borderRadius: "var(--radius-sm)",
            padding: "6px 14px",
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            background: "rgba(255,255,255,0.01)",
            transition: "all var(--transition-fast)"
          }}>
            <ArrowLeft style={{ width: 14, height: 14 }} /> Back to Directory
          </Link>
        </div>
      </header>

      <main className="container" style={{ position: "relative", zIndex: 10, padding: "var(--spacing-xxl) var(--spacing-lg)" }}>
        {/* User Account Header */}
        <div className="glass-card animate-fade-in" style={{
          padding: "var(--spacing-lg)",
          background: "rgba(13, 17, 23, 0.45)",
          border: "1px solid var(--glass-border)",
          borderRadius: "var(--radius-lg)",
          display: "flex",
          alignItems: "center",
          gap: "20px",
          marginBottom: "var(--spacing-xl)",
          flexWrap: "wrap"
        }}>
          <div style={{
            width: "60px",
            height: "60px",
            borderRadius: "50%",
            background: "var(--grad-gold)",
            color: "#000",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 800,
            fontSize: "1.4rem"
          }}>
            {user.email[0].toUpperCase()}
          </div>
          <div style={{ flex: 1, minWidth: "200px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
              <h2 style={{ fontSize: "1.4rem", fontWeight: 800 }}>{user.email}</h2>
              <span style={{
                padding: "3px 10px",
                borderRadius: "var(--radius-full)",
                fontSize: "0.72rem",
                fontWeight: 700,
                background: user.role === "ADMIN" ? "rgba(188,140,255,0.12)" : "rgba(88,166,255,0.1)",
                color: user.role === "ADMIN" ? "#bc8cff" : "var(--color-primary)"
              }}>
                {user.role}
              </span>
              {user.verified ? (
                <span style={{ color: "var(--color-success)", background: "var(--color-success-bg)", padding: "2px 8px", borderRadius: "var(--radius-sm)", fontSize: "0.75rem", fontWeight: 600 }}>
                  ✓ KYC Verified
                </span>
              ) : (
                <span style={{ color: "var(--color-danger)", background: "var(--color-danger-bg)", padding: "2px 8px", borderRadius: "var(--radius-sm)", fontSize: "0.75rem", fontWeight: 600 }}>
                  ✗ Unverified
                </span>
              )}
            </div>
            <p style={{ color: "var(--text-muted)", fontSize: "0.8rem", marginTop: "6px" }}>
              Network Node ID: <span style={{ fontFamily: "var(--font-mono)", color: "var(--text-secondary)" }}>{user.id}</span> • Registered on {new Date(user.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
            </p>
          </div>
        </div>

        {/* Audit KPI Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "var(--spacing-md)", marginBottom: "var(--spacing-xxl)" }}>
          <KpiBox label="Demo Balance" value={`$${user.demoBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}`} icon={<DollarSign style={{ width: 22, height: 22, color: "var(--color-warning)" }} />} />
          <KpiBox label="Open Positions" value={openPositions.length.toString()} icon={<FolderOpen style={{ width: 22, height: 22, color: "var(--color-primary)" }} />} />
          <KpiBox label="Closed Trades" value={user._count.trades.toString()} icon={<History style={{ width: 22, height: 22, color: "#bc8cff" }} />} />
          <KpiBox label="Trading Win Rate" value={`${winRate}%`} icon={<Award style={{ width: 22, height: 22, color: "var(--color-success)" }} />} />
          <KpiBox 
            label="Historical P&L" 
            value={`${totalPnl >= 0 ? "+" : ""}$${totalPnl.toLocaleString("en-US", { minimumFractionDigits: 2 })}`} 
            icon={<Activity style={{ width: 22, height: 22, color: totalPnl >= 0 ? "var(--color-success)" : "var(--color-danger)" }} />} 
            pnl={totalPnl}
          />
        </div>

        {/* Tab Switcher */}
        <div style={{ display: "flex", gap: "8px", borderBottom: "1px solid var(--border-color)", paddingBottom: "12px", marginBottom: "var(--spacing-lg)" }}>
          <button 
            id="tab-positions" 
            onClick={() => setTab("positions")} 
            style={{
              padding: "10px 20px",
              background: tab === "positions" ? "rgba(240, 185, 11, 0.08)" : "transparent",
              border: "1px solid " + (tab === "positions" ? "rgba(240, 185, 11, 0.3)" : "transparent"),
              borderRadius: "var(--radius-md)",
              cursor: "pointer",
              color: tab === "positions" ? "var(--color-warning)" : "var(--text-secondary)",
              fontSize: "0.9rem",
              fontWeight: 600,
              transition: "all var(--transition-fast)",
              display: "flex",
              alignItems: "center",
              gap: "8px"
            }}
          >
            <FolderOpen style={{ width: 16, height: 16 }} /> Open Leverage Positions ({openPositions.length})
          </button>
          <button 
            id="tab-trades" 
            onClick={() => setTab("trades")} 
            style={{
              padding: "10px 20px",
              background: tab === "trades" ? "rgba(240, 185, 11, 0.08)" : "transparent",
              border: "1px solid " + (tab === "trades" ? "rgba(240, 185, 11, 0.3)" : "transparent"),
              borderRadius: "var(--radius-md)",
              cursor: "pointer",
              color: tab === "trades" ? "var(--color-warning)" : "var(--text-secondary)",
              fontSize: "0.9rem",
              fontWeight: 600,
              transition: "all var(--transition-fast)",
              display: "flex",
              alignItems: "center",
              gap: "8px"
            }}
          >
            <History style={{ width: 16, height: 16 }} /> Audited Closed Trades ({user.trades.length})
          </button>
        </div>

        {/* Tab Content */}
        <div className="glass-card" style={{ padding: "0", border: "1px solid var(--glass-border)", background: "rgba(13, 17, 23, 0.4)", borderRadius: "var(--radius-lg)", overflow: "hidden" }}>
          {tab === "positions" ? (
            openPositions.length === 0 ? (
              <div style={{ padding: "60px", textAlign: "center", color: "var(--text-secondary)" }}>
                <FolderOpen style={{ width: 44, height: 44, color: "var(--text-muted)", margin: "0 auto 12px" }} />
                <p style={{ fontSize: "0.95rem" }}>This user currently has no open trading positions.</p>
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="premium-table">
                  <thead>
                    <tr>
                      <th>Asset</th>
                      <th>Direction</th>
                      <th>Type</th>
                      <th>Volume / Size</th>
                      <th>Entry Rate</th>
                      <th>Current Rate</th>
                      <th>Floating P&L</th>
                      <th style={{ textAlign: "right" }}>Opened Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {openPositions.map((p) => {
                      const current = PRICES[p.asset] ?? p.entryPrice;
                      const diff = p.side === "BUY" ? current - p.entryPrice : p.entryPrice - current;
                      const pnl = +(diff * p.amount).toFixed(2);
                      const pct = +((diff / p.entryPrice) * 100).toFixed(2);
                      return (
                        <tr key={p.id}>
                          <td>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: ASSET_COLORS[p.asset] ?? "#58a6ff" }} />
                              <strong style={{ color: "var(--text-primary)" }}>{p.asset}</strong>
                            </div>
                          </td>
                          <td>
                            <span style={{
                              padding: "2px 8px",
                              borderRadius: "var(--radius-sm)",
                              fontSize: "0.75rem",
                              fontWeight: 700,
                              background: p.side === "BUY" ? "var(--color-success-bg)" : "var(--color-danger-bg)",
                              color: p.side === "BUY" ? "var(--color-success)" : "var(--color-danger)"
                            }}>
                              {p.side}
                            </span>
                          </td>
                          <td>{p.type}</td>
                          <td style={{ fontFamily: "var(--font-mono)" }}>{p.amount}</td>
                          <td style={{ fontFamily: "var(--font-mono)" }}>${p.entryPrice.toLocaleString()}</td>
                          <td style={{ fontFamily: "var(--font-mono)" }}>${current.toLocaleString()}</td>
                          <td style={{ fontWeight: 700, color: pnl >= 0 ? "var(--color-success)" : "var(--color-danger)", fontFamily: "var(--font-mono)" }}>
                            {pnl >= 0 ? "+" : ""}${pnl.toLocaleString()} ({pct >= 0 ? "+" : ""}{pct}%)
                          </td>
                          <td style={{ textAlign: "right", color: "var(--text-muted)", fontSize: "0.85rem", fontFamily: "var(--font-mono)" }}>
                            {new Date(p.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : (
            user.trades.length === 0 ? (
              <div style={{ padding: "60px", textAlign: "center", color: "var(--text-secondary)" }}>
                <History style={{ width: 44, height: 44, color: "var(--text-muted)", margin: "0 auto 12px" }} />
                <p style={{ fontSize: "0.95rem" }}>This user has not executed any historical trades.</p>
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="premium-table">
                  <thead>
                    <tr>
                      <th>Closed Date</th>
                      <th>Asset</th>
                      <th>Direction</th>
                      <th>Volume</th>
                      <th>Entry Price</th>
                      <th>Exit Price</th>
                      <th style={{ textAlign: "right" }}>Realized P&L</th>
                    </tr>
                  </thead>
                  <tbody>
                    {user.trades.map((t) => (
                      <tr key={t.id}>
                        <td style={{ color: "var(--text-muted)", fontSize: "0.85rem", fontFamily: "var(--font-mono)" }}>
                          {new Date(t.closedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                        </td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: ASSET_COLORS[t.asset] ?? "#58a6ff" }} />
                            <strong>{t.asset}</strong>
                          </div>
                        </td>
                        <td>
                          <span style={{
                            padding: "2px 8px",
                            borderRadius: "var(--radius-sm)",
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            background: t.side === "BUY" ? "var(--color-success-bg)" : "var(--color-danger-bg)",
                            color: t.side === "BUY" ? "var(--color-success)" : "var(--color-danger)"
                          }}>
                            {t.side}
                          </span>
                        </td>
                        <td style={{ fontFamily: "var(--font-mono)" }}>{t.amount}</td>
                        <td style={{ fontFamily: "var(--font-mono)" }}>${t.entryPrice.toLocaleString()}</td>
                        <td style={{ fontFamily: "var(--font-mono)" }}>${t.exitPrice.toLocaleString()}</td>
                        <td style={{ textAlign: "right", fontWeight: 700, color: t.pnl >= 0 ? "var(--color-success)" : "var(--color-danger)", fontFamily: "var(--font-mono)" }}>
                          {t.pnl >= 0 ? "+" : ""}${t.pnl.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </div>
      </main>
    </div>
  );
}

function KpiBox({ label, value, icon, pnl }: { label: string; value: string; icon: React.ReactNode; pnl?: number }) {
  const valueColor = pnl !== undefined 
    ? (pnl >= 0 ? "var(--color-success)" : "var(--color-danger)") 
    : "var(--text-primary)";

  return (
    <div className="glass-card" style={{
      background: "rgba(13, 17, 23, 0.45)",
      border: "1px solid var(--glass-border)",
      borderRadius: "var(--radius-lg)",
      padding: "16px 20px",
      display: "flex",
      alignItems: "center",
      gap: "12px"
    }}>
      <div style={{
        background: "rgba(255, 255, 255, 0.02)",
        border: "1px solid var(--border-color)",
        padding: "8px",
        borderRadius: "var(--radius-md)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center"
      }}>
        {icon}
      </div>
      <div>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</p>
        <p style={{ fontWeight: 800, fontSize: "1.2rem", color: valueColor, fontFamily: "var(--font-mono)", marginTop: "2px" }}>{value}</p>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  loadingWrap: { minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "var(--bg-main)" },
  spinner: { width: 40, height: 40, border: "3px solid var(--border-color)", borderTopColor: "var(--color-warning)", borderRadius: "50%", animation: "spin 0.8s linear infinite" },
};
