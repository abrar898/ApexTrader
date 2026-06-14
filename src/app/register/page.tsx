"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { TrendingUp, Mail, Lock, AlertCircle, Sparkles, ArrowRight } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to register");
      }

      router.push("/trade");
      router.refresh();
    } catch (err: any) {
      setError(err?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      background: "radial-gradient(circle at center, #1b2030 0%, #0b0e11 100%)",
      color: "var(--text-primary)",
      fontFamily: "var(--font-sans)",
      justifyContent: "center",
      alignItems: "center",
      padding: "var(--spacing-lg)"
    }}>
      <div className="animate-fade-in" style={{ width: "100%", maxWidth: "420px" }}>
        {/* Logo and Brand */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: "var(--spacing-xl)", gap: "var(--spacing-xs)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)" }}>
            <TrendingUp style={{ color: "var(--color-warning)", width: 32, height: 32 }} />
            <span style={{ fontSize: "1.75rem", fontWeight: 800, letterSpacing: "-0.5px" }}>
              Apex<span style={{ color: "var(--color-warning)" }}>Trader</span>
            </span>
          </div>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>Premium Virtual Crypto Exchange</p>
        </div>

        {/* Card */}
        <div className="card" style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border-color)",
          boxShadow: "var(--shadow-xl)",
          padding: "var(--spacing-xl)"
        }}>
          <h2 style={{ fontSize: "1.5rem", fontWeight: 700, marginBottom: "var(--spacing-sm)", textAlign: "center" }}>
            Create Demo Account
          </h2>
          
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--spacing-xs)",
            justifyContent: "center",
            color: "var(--color-success)",
            fontSize: "0.85rem",
            fontWeight: 600,
            marginBottom: "var(--spacing-lg)"
          }}>
            <Sparkles style={{ width: 14, height: 14 }} />
            Includes $10,000 in virtual trading cash!
          </div>

          {error && (
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--spacing-sm)",
              background: "var(--color-danger-bg)",
              border: "1px solid var(--color-danger)",
              color: "var(--color-danger)",
              padding: "var(--spacing-sm)",
              borderRadius: "var(--radius-md)",
              fontSize: "0.85rem",
              marginBottom: "var(--spacing-md)"
            }}>
              <AlertCircle style={{ flexShrink: 0, width: 16, height: 16 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <label className="input-label" htmlFor="register-email">Email Address</label>
              <div style={{ position: "relative" }}>
                <Mail style={{
                  position: "absolute",
                  left: "var(--spacing-md)",
                  top: "50%",
                  transform: "translateY(-50%)",
                  width: 18,
                  height: 18,
                  color: "var(--text-muted)"
                }} />
                <input
                  id="register-email"
                  className="input-field"
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                  style={{ paddingLeft: "2.75rem" }}
                />
              </div>
            </div>

            <div className="input-group">
              <label className="input-label" htmlFor="register-password">Password</label>
              <div style={{ position: "relative" }}>
                <Lock style={{
                  position: "absolute",
                  left: "var(--spacing-md)",
                  top: "50%",
                  transform: "translateY(-50%)",
                  width: 18,
                  height: 18,
                  color: "var(--text-muted)"
                }} />
                <input
                  id="register-password"
                  className="input-field"
                  type="password"
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  style={{ paddingLeft: "2.75rem" }}
                />
              </div>
            </div>

            <div className="input-group" style={{ marginBottom: "var(--spacing-lg)" }}>
              <label className="input-label" htmlFor="register-confirm-password">Confirm Password</label>
              <div style={{ position: "relative" }}>
                <Lock style={{
                  position: "absolute",
                  left: "var(--spacing-md)",
                  top: "50%",
                  transform: "translateY(-50%)",
                  width: 18,
                  height: 18,
                  color: "var(--text-muted)"
                }} />
                <input
                  id="register-confirm-password"
                  className="input-field"
                  type="password"
                  placeholder="Repeat your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  disabled={loading}
                  style={{ paddingLeft: "2.75rem" }}
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{
                width: "100%",
                background: "var(--color-warning)",
                color: "#0b0e11",
                fontWeight: 600,
                fontSize: "1rem",
                padding: "var(--spacing-sm) 0",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                gap: "var(--spacing-xs)",
                border: "none",
                cursor: "pointer",
                borderRadius: "var(--radius-md)",
                transition: "opacity 0.2s"
              }}
              onMouseEnter={(e) => e.currentTarget.style.opacity = "0.9"}
              onMouseLeave={(e) => e.currentTarget.style.opacity = "1"}
            >
              {loading ? "Creating Account..." : "Create Account"}
              {!loading && <ArrowRight style={{ width: 18, height: 18 }} />}
            </button>
          </form>
        </div>

        {/* Login link */}
        <p style={{ textAlign: "center", marginTop: "var(--spacing-lg)", fontSize: "0.9rem", color: "var(--text-secondary)" }}>
          Already have an account?{" "}
          <Link href="/login" style={{ color: "var(--color-warning)", fontWeight: 600 }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
