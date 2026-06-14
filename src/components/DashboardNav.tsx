"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TrendingUp, Wallet, LayoutDashboard, UserCog, LogOut } from "lucide-react";

interface User {
  email: string;
  demoBalance: number;
  role: string;
}

export function DashboardNav({ user }: { user: User | null }) {
  const pathname = usePathname();

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      window.location.href = "/";
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <header className="nav-glass" style={{
      padding: "var(--spacing-md) var(--spacing-xl)",
      position: "sticky",
      top: 0,
      zIndex: 100,
    }}>
      <div className="container" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        {/* Brand */}
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: "var(--spacing-sm)", textDecoration: "none" }}>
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
          <span style={{ fontSize: "1.4rem", fontWeight: 800, letterSpacing: "-0.5px", color: "var(--text-primary)" }}>
            Apex<span className="gradient-text-gold">Trader</span>
          </span>
        </Link>

        {/* Links */}
        <nav className="nav-links" style={{ display: "flex", gap: "var(--spacing-lg)", alignItems: "center" }}>
          <Link href="/trade" style={{ 
            fontSize: "0.95rem", 
            fontWeight: pathname === "/trade" ? 700 : 500,
            color: pathname === "/trade" ? "var(--color-warning)" : "var(--text-secondary)",
            transition: "color 0.2s"
          }}>
            Trade
          </Link>
          <Link href="/portfolio" style={{ 
            fontSize: "0.95rem", 
            fontWeight: pathname === "/portfolio" ? 700 : 500,
            color: pathname === "/portfolio" ? "var(--color-warning)" : "var(--text-secondary)",
            transition: "color 0.2s"
          }}>
            Portfolio
          </Link>
          <Link href="/reporting" style={{ 
            fontSize: "0.95rem", 
            fontWeight: pathname === "/reporting" ? 700 : 500,
            color: pathname === "/reporting" ? "var(--color-warning)" : "var(--text-secondary)",
            transition: "color 0.2s"
          }}>
            Reporting
          </Link>
          {user?.role === "ADMIN" && (
            <Link href="/admin" style={{ 
              fontSize: "0.95rem", 
              fontWeight: pathname?.startsWith("/admin") ? 700 : 500,
              color: pathname?.startsWith("/admin") ? "var(--color-warning)" : "var(--text-secondary)",
              transition: "color 0.2s",
              display: "flex",
              alignItems: "center",
              gap: "4px"
            }}>
              <UserCog size={16} /> Admin
            </Link>
          )}
        </nav>

        {/* User Info & Actions */}
        <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-md)" }}>
          {user ? (
            <>
              <div style={{
                background: "var(--bg-input)",
                border: "1px solid var(--border-color)",
                borderRadius: "var(--radius-full)",
                padding: "6px 14px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontSize: "0.85rem",
                fontWeight: 600
              }}>
                <Wallet size={14} style={{ color: "var(--color-warning)" }} />
                <span>${user.demoBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}</span>
              </div>
              <button onClick={handleLogout} style={{
                background: "transparent",
                border: "none",
                color: "var(--text-muted)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "6px"
              }} title="Sign Out">
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Loading...</div>
          )}
        </div>
      </div>
    </header>
  );
}
