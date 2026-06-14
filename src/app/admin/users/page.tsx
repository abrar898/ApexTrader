"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  Users, 
  Shield, 
  CheckCircle2, 
  XCircle, 
  ArrowLeft, 
  Search, 
  Sparkles, 
  LayoutDashboard,
  TrendingUp,
  DollarSign
} from "lucide-react";

interface AdminUser {
  id: string;
  email: string;
  role: string;
  verified: boolean;
  demoBalance: number;
  createdAt: string;
  _count: {
    positions: number;
    trades: number;
  };
}

export default function AdminUsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    if (!token) { router.replace("/login"); return; }

    fetch("/api/admin/users")
      .then((r) => {
        if (r.status === 403) throw new Error("forbidden");
        return r.json();
      })
      .then((data) => {
        if (data.users) setUsers(data.users);
        else throw new Error(data.error ?? "Failed to load users");
      })
      .catch((e) => {
        if (e.message === "forbidden") router.replace("/");
        else setError(e.message);
      })
      .finally(() => setLoading(false));
  }, [router]);

  const filtered = users.filter(
    (u) =>
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.role.toLowerCase().includes(search.toLowerCase())
  );

  const totalUsers = users.length;
  const adminCount = users.filter((u) => u.role === "ADMIN").length;
  const verifiedCount = users.filter((u) => u.verified).length;

  if (loading) {
    return (
      <div style={styles.loadingWrap}>
        <div style={styles.spinner} />
        <p style={{ color: "var(--text-secondary)", marginTop: 16, fontFamily: "var(--font-sans)", fontWeight: 500 }}>
          Securing User Directory…
        </p>
      </div>
    );
  }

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
            <Link href="/admin" style={{ fontSize: "0.9rem", color: "var(--text-secondary)", fontWeight: 500, display: "flex", alignItems: "center", gap: "6px" }}>
              <LayoutDashboard style={{ width: 16, height: 16 }} /> Dashboard
            </Link>
            <Link href="/admin/users" style={{ fontSize: "0.9rem", color: "var(--color-warning)", fontWeight: 600, display: "flex", alignItems: "center", gap: "6px" }}>
              <Users style={{ width: 16, height: 16 }} /> Users
            </Link>
          </nav>

          <Link href="/" style={{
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
            <ArrowLeft style={{ width: 14, height: 14 }} /> Exit Terminal
          </Link>
        </div>
      </header>

      <main className="container" style={{ position: "relative", zIndex: 10, padding: "var(--spacing-xxl) var(--spacing-lg)" }}>
        <div style={{ marginBottom: "var(--spacing-xxl)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--color-warning)", fontSize: "0.9rem", fontWeight: 600, marginBottom: "8px" }}>
            <Sparkles style={{ width: 16, height: 16 }} /> Database Registrations
          </div>
          <h1 style={{ fontSize: "2.5rem", fontWeight: 800, letterSpacing: "-1px" }}>
            User <span className="gradient-text-gold">Directory</span>
          </h1>
          <p style={{ color: "var(--text-secondary)", marginTop: "4px" }}>Audit balances, monitor open positions and historical trades</p>
        </div>

        {/* Stats Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "var(--spacing-md)", marginBottom: "var(--spacing-xxl)" }}>
          <StatChip icon={<Users style={{ width: 20, height: 20 }} />} label="Total Registered" value={totalUsers} color="var(--text-primary)" />
          <StatChip icon={<Shield style={{ width: 20, height: 20 }} />} label="Administrators" value={adminCount} color="#bc8cff" />
          <StatChip icon={<CheckCircle2 style={{ width: 20, height: 20 }} />} label="KYC Verified" value={verifiedCount} color="var(--color-success)" />
          <StatChip icon={<XCircle style={{ width: 20, height: 20 }} />} label="Unverified Accounts" value={totalUsers - verifiedCount} color="var(--color-danger)" />
        </div>

        {/* Search Input Card */}
        <div style={{ position: "relative", marginBottom: "var(--spacing-lg)" }}>
          <Search style={{ position: "absolute", left: "16px", top: "50%", transform: "translateY(-50%)", width: 18, height: 18, color: "var(--text-secondary)" }} />
          <input
            id="admin-user-search"
            type="text"
            placeholder="Search accounts by email address, ID or system role..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: "100%",
              padding: "14px 16px 14px 48px",
              background: "rgba(13, 17, 23, 0.4)",
              border: "1px solid var(--border-color)",
              borderRadius: "var(--radius-lg)",
              color: "var(--text-primary)",
              fontSize: "0.95rem",
              outline: "none",
              transition: "border-color var(--transition-fast)"
            }}
          />
        </div>

        {error && (
          <div style={{ background: "var(--color-danger-bg)", color: "var(--color-danger)", border: "1px solid var(--color-danger)", padding: "12px 16px", borderRadius: "var(--radius-md)", marginBottom: "var(--spacing-md)" }}>
            ⚠️ {error}
          </div>
        )}

        {/* Main Users Table */}
        <div className="glass-card" style={{ padding: "0", border: "1px solid var(--glass-border)", background: "rgba(13, 17, 23, 0.4)", borderRadius: "var(--radius-lg)", overflow: "hidden" }}>
          {filtered.length === 0 ? (
            <div style={{ padding: "60px", textAlign: "center", color: "var(--text-secondary)" }}>
              <Users style={{ width: 48, height: 48, color: "var(--text-muted)", margin: "0 auto 12px" }} />
              <p style={{ fontSize: "1rem" }}>{search ? "No matching accounts found." : "No accounts currently registered."}</p>
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="premium-table">
                <thead>
                  <tr>
                    <th>Account Email</th>
                    <th>System Role</th>
                    <th>Verified Status</th>
                    <th>Demo Wallet</th>
                    <th>Open / Trades</th>
                    <th>Creation Date</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                          <div style={{
                            width: "34px",
                            height: "34px",
                            borderRadius: "50%",
                            background: "var(--grad-gold)",
                            color: "#000",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 800,
                            fontSize: "0.8rem"
                          }}>
                            {u.email[0].toUpperCase()}
                          </div>
                          <div style={{ display: "flex", flexDirection: "column" }}>
                            <span style={{ fontWeight: 600 }}>{u.email}</span>
                            <span style={{ fontSize: "0.68rem", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>UUID: {u.id}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span style={{
                          padding: "3px 10px",
                          borderRadius: "var(--radius-full)",
                          fontSize: "0.72rem",
                          fontWeight: 700,
                          background: u.role === "ADMIN" ? "rgba(188,140,255,0.12)" : "rgba(88,166,255,0.1)",
                          color: u.role === "ADMIN" ? "#bc8cff" : "var(--color-primary)"
                        }}>
                          {u.role === "ADMIN" ? "🛡️ ADMIN" : "👤 USER"}
                        </span>
                      </td>
                      <td>
                        {u.verified ? (
                          <span style={{ color: "var(--color-success)", display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "0.85rem", fontWeight: 600 }}>
                            <CheckCircle2 style={{ width: 14, height: 14 }} /> Verified
                          </span>
                        ) : (
                          <span style={{ color: "var(--color-danger)", display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "0.85rem", fontWeight: 600 }}>
                            <XCircle style={{ width: 14, height: 14 }} /> Unverified
                          </span>
                        )}
                      </td>
                      <td style={{ fontWeight: 700, color: "var(--color-warning)", fontFamily: "var(--font-mono)" }}>
                        ${u.demoBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>
                      <td style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                        <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>{u._count.positions}</span> Open / <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>{u._count.trades}</span> Closed
                      </td>
                      <td style={{ fontSize: "0.85rem", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
                        {new Date(u.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <Link
                          href={`/admin/users/${u.id}`}
                          className="btn btn-secondary btn-sm"
                          style={{
                            borderRadius: "var(--radius-sm)",
                            padding: "6px 12px",
                            fontSize: "0.75rem",
                            border: "1px solid var(--border-color)",
                            background: "rgba(255,255,255,0.01)"
                          }}
                        >
                          View Portfolio →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <p style={{ color: "var(--text-muted)", fontSize: "0.78rem", textAlign: "center", marginTop: "16px" }}>
          Displaying {filtered.length} of {totalUsers} user account{totalUsers !== 1 ? "s" : ""}
        </p>
      </main>
    </div>
  );
}

function StatChip({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: string }) {
  return (
    <div className="glass-card" style={{
      background: "rgba(13, 17, 23, 0.45)",
      border: "1px solid var(--glass-border)",
      borderRadius: "var(--radius-lg)",
      padding: "16px 20px",
      display: "flex",
      alignItems: "center",
      gap: "14px"
    }}>
      <div style={{
        background: "rgba(255,255,255,0.02)",
        border: "1px solid var(--border-color)",
        padding: "8px",
        borderRadius: "var(--radius-md)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color
      }}>
        {icon}
      </div>
      <div>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.75rem" }}>{label}</p>
        <p style={{ fontWeight: 800, fontSize: "1.4rem", color, fontFamily: "var(--font-mono)", marginTop: "2px" }}>{value}</p>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  loadingWrap: { minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "var(--bg-main)" },
  spinner: { width: 40, height: 40, border: "3px solid var(--border-color)", borderTopColor: "var(--color-warning)", borderRadius: "50%", animation: "spin 0.8s linear infinite" },
};
