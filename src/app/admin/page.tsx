"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  Users, 
  Shield, 
  FolderOpen, 
  Activity, 
  ArrowUpRight, 
  CheckCircle2, 
  XCircle, 
  ChevronRight, 
  TrendingUp, 
  Sparkles,
  DollarSign,
  Briefcase,
  Layers,
  History,
  LayoutDashboard
} from "lucide-react";

interface AdminUser {
  id: string;
  email: string;
  role: string;
  verified: boolean;
  demoBalance: number;
  createdAt: string;
  _count: { positions: number; trades: number };
}

export default function AdminPage() {
  const router = useRouter();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    if (!token) { router.replace("/login"); return; }

    fetch("/api/admin/users")
      .then((r) => {
        if (r.status === 403) { router.replace("/"); return null; }
        return r.json();
      })
      .then((data) => {
        if (data?.users) setUsers(data.users);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [router]);

  const totalUsers = users.length;
  const totalPositions = users.reduce((s, u) => s + u._count.positions, 0);
  const totalTrades = users.reduce((s, u) => s + u._count.trades, 0);
  const verifiedUsers = users.filter((u) => u.verified).length;
  const recentUsers = users.slice(0, 5); // already ordered desc

  if (loading) {
    return (
      <div style={styles.loadingWrap}>
        <div style={styles.spinner} />
        <p style={{ color: "var(--text-secondary)", marginTop: 16, fontFamily: "var(--font-sans)", fontWeight: 500 }}>
          Securing Admin Terminal…
        </p>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-main)", color: "var(--text-primary)", position: "relative", overflowX: "hidden", fontFamily: "var(--font-sans)" }}>
      {/* Background grid and glows */}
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
        background: "radial-gradient(circle, rgba(88, 166, 255, 0.04) 0%, transparent 70%)",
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

          <nav style={{ display: "flex", gap: "var(--spacing-lg)", alignItems: "center" }}>
            <Link href="/admin" style={{ fontSize: "0.9rem", color: "var(--color-warning)", fontWeight: 600, display: "flex", alignItems: "center", gap: "6px" }}>
              <LayoutDashboard style={{ width: 16, height: 16 }} /> Dashboard
            </Link>
            <Link href="/admin/users" style={{ fontSize: "0.9rem", color: "var(--text-secondary)", fontWeight: 500, display: "flex", alignItems: "center", gap: "6px" }}>
              <Users style={{ width: 16, height: 16 }} /> Users
            </Link>
            <Link href="/trade" style={{ fontSize: "0.9rem", color: "var(--text-secondary)", fontWeight: 500 }}>Terminal</Link>
            <Link href="/portfolio" style={{ fontSize: "0.9rem", color: "var(--text-secondary)", fontWeight: 500 }}>Portfolio</Link>
          </nav>

          <div style={{ display: "flex", gap: "var(--spacing-md)", alignItems: "center" }}>
            <div style={{
              background: "rgba(188,140,255,0.08)",
              color: "#bc8cff",
              border: "1px solid rgba(188,140,255,0.25)",
              borderRadius: "var(--radius-full)",
              padding: "4px 14px",
              fontSize: "0.8rem",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: "6px"
            }}>
              <Shield style={{ width: 13, height: 13 }} /> Admin Mode
            </div>
          </div>
        </div>
      </header>

      <main className="container" style={{ position: "relative", zIndex: 10, padding: "var(--spacing-xxl) var(--spacing-lg)" }}>
        {/* Welcome Header */}
        <div style={{ marginBottom: "var(--spacing-xxl)", display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--color-warning)", fontSize: "0.9rem", fontWeight: 600, marginBottom: "8px" }}>
              <Sparkles style={{ width: 16, height: 16 }} /> System Control Panel
            </div>
            <h1 style={{ fontSize: "2.5rem", fontWeight: 800, letterSpacing: "-1px" }}>
              Overview <span className="gradient-text-gold">Analytics</span>
            </h1>
            <p style={{ color: "var(--text-secondary)", marginTop: "4px" }}>Platform health, account verifications, and positions</p>
          </div>
        </div>

        {/* Stats Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "var(--spacing-md)", marginBottom: "var(--spacing-xxl)" }}>
          <StatCard 
            icon={<Users style={{ color: "var(--color-primary)", width: 24, height: 24 }} />} 
            label="Total Registrations" 
            value={totalUsers} 
            color="var(--color-primary)"
            desc="Total unique registered accounts"
          />
          <StatCard 
            icon={<CheckCircle2 style={{ color: "var(--color-success)", width: 24, height: 24 }} />} 
            label="Verified Users" 
            value={verifiedUsers} 
            color="var(--color-success)"
            desc="KYC verified email accounts"
          />
          <StatCard 
            icon={<FolderOpen style={{ color: "var(--color-warning)", width: 24, height: 24 }} />} 
            label="Active Positions" 
            value={totalPositions} 
            color="var(--color-warning)"
            desc="Open leveraged demo positions"
          />
          <StatCard 
            icon={<Activity style={{ color: "#bc8cff", width: 24, height: 24 }} />} 
            label="Executed Trades" 
            value={totalTrades} 
            color="#bc8cff"
            desc="Completed paper trades logs"
          />
        </div>

        {/* Quick Actions */}
        <div style={{ marginBottom: "var(--spacing-xxl)" }}>
          <h2 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "var(--spacing-md)", display: "flex", alignItems: "center", gap: "8px" }}>
            <Layers style={{ width: 18, height: 18, color: "var(--color-warning)" }} /> Administrative Controls
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "var(--spacing-md)" }}>
            <QuickLink href="/admin/users" icon={<Users style={{ width: 24, height: 24, color: "var(--color-primary)" }} />} title="User Directory" desc="Manage limits, reset user balances, view stats" />
            <QuickLink href="/trade" icon={<Briefcase style={{ width: 24, height: 24, color: "var(--color-warning)" }} />} title="Trading Dashboard" desc="Simulate and test orders live" />
            <QuickLink href="/portfolio" icon={<Layers style={{ width: 24, height: 24, color: "#bc8cff" }} />} title="System Portfolios" desc="Overview user balances and leverage" />
            <QuickLink href="/reporting" icon={<History style={{ width: 24, height: 24, color: "var(--color-success)" }} />} title="Transaction Reports" desc="Track PnL audits and logs" />
          </div>
        </div>

        {/* Recent Signups Block */}
        <div className="glass-card animate-fade-in" style={{ padding: "0", border: "1px solid var(--glass-border)", background: "rgba(13, 17, 23, 0.4)", borderRadius: "var(--radius-lg)", overflow: "hidden" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "var(--spacing-lg)", borderBottom: "1px solid var(--border-color)" }}>
            <div>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 700 }}>Recent Registrations</h3>
              <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>Review latest user signups on the network</p>
            </div>
            <Link href="/admin/users" style={{ color: "var(--color-warning)", fontSize: "0.85rem", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "4px" }}>
              Manage Directory <ChevronRight style={{ width: 16, height: 16 }} />
            </Link>
          </div>

          {recentUsers.length === 0 ? (
            <div style={{ padding: "40px", textAlign: "center", color: "var(--text-secondary)" }}>
              <Users style={{ width: 40, height: 40, color: "var(--text-muted)", margin: "0 auto 12px" }} />
              <p style={{ fontSize: "0.9rem" }}>No users registered yet on the Turso database.</p>
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="premium-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Verified</th>
                    <th>Demo Balance</th>
                    <th style={{ textAlign: "right" }}>Joined Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentUsers.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                          <div style={{
                            width: "36px",
                            height: "36px",
                            borderRadius: "50%",
                            background: "var(--grad-gold)",
                            color: "#000",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 800,
                            fontSize: "0.85rem"
                          }}>
                            {u.email[0].toUpperCase()}
                          </div>
                          <div style={{ display: "flex", flexDirection: "column" }}>
                            <span style={{ fontWeight: 600 }}>{u.email}</span>
                            <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>ID: {u.id.substring(0, 8)}...</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span style={{
                          padding: "3px 10px",
                          borderRadius: "var(--radius-full)",
                          fontSize: "0.75rem",
                          fontWeight: 600,
                          background: u.role === "ADMIN" ? "rgba(188,140,255,0.12)" : "rgba(88,166,255,0.1)",
                          color: u.role === "ADMIN" ? "#bc8cff" : "var(--color-primary)"
                        }}>
                          {u.role}
                        </span>
                      </td>
                      <td>
                        {u.verified ? (
                          <span style={{ color: "var(--color-success)", display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "0.85rem", fontWeight: 600 }}>
                            <CheckCircle2 style={{ width: 14, height: 14 }} /> Verified
                          </span>
                        ) : (
                          <span style={{ color: "var(--color-danger)", display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "0.85rem", fontWeight: 600 }}>
                            <XCircle style={{ width: 14, height: 14 }} /> Pending
                          </span>
                        )}
                      </td>
                      <td style={{ fontWeight: 700, color: "var(--color-warning)", fontFamily: "var(--font-mono)" }}>
                        ${u.demoBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>
                      <td style={{ textAlign: "right", color: "var(--text-secondary)", fontSize: "0.85rem", fontFamily: "var(--font-mono)" }}>
                        {new Date(u.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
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

function StatCard({ icon, label, value, color, desc }: { icon: React.ReactNode; label: string; value: number; color: string; desc: string }) {
  return (
    <div className="glass-card" style={{
      background: "rgba(13, 17, 23, 0.45)",
      border: "1px solid var(--glass-border)",
      borderRadius: "var(--radius-lg)",
      padding: "var(--spacing-lg)",
      display: "flex",
      flexDirection: "column",
      gap: "12px",
      position: "relative",
      overflow: "hidden"
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ color: "var(--text-secondary)", fontSize: "0.85rem", fontWeight: 600 }}>{label}</span>
        <div style={{
          background: `rgba(255, 255, 255, 0.02)`,
          border: "1px solid var(--border-color)",
          padding: "8px",
          borderRadius: "var(--radius-md)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center"
        }}>
          {icon}
        </div>
      </div>
      <div>
        <div style={{ fontSize: "2rem", fontWeight: 800, fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>
          {value.toLocaleString()}
        </div>
        <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "4px" }}>
          {desc}
        </div>
      </div>
    </div>
  );
}

function QuickLink({ href, icon, title, desc }: { href: string; icon: React.ReactNode; title: string; desc: string }) {
  return (
    <Link href={href} className="glow-card" style={{
      background: "rgba(13, 17, 23, 0.5)",
      border: "1px solid var(--border-color)",
      borderRadius: "var(--radius-lg)",
      padding: "var(--spacing-lg)",
      display: "flex",
      alignItems: "flex-start",
      gap: "16px",
      textDecoration: "none",
      transition: "all var(--transition-fast)"
    }}>
      <div style={{
        background: "rgba(255,255,255,0.02)",
        border: "1px solid var(--border-color)",
        padding: "10px",
        borderRadius: "var(--radius-md)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center"
      }}>
        {icon}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
        <h4 style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--text-primary)" }}>{title}</h4>
        <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)", lineHeight: "1.4" }}>{desc}</p>
      </div>
    </Link>
  );
}

const styles: Record<string, React.CSSProperties> = {
  loadingWrap: { minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "var(--bg-main)" },
  spinner: { width: 40, height: 40, border: "3px solid var(--border-color)", borderTopColor: "var(--color-warning)", borderRadius: "50%", animation: "spin 0.8s linear infinite" },
};
