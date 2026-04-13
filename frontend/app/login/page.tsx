"use client";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import Link from "next/link";
import { Mail, Lock, Zap, Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading]   = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success("Welcome back!");
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: "radial-gradient(ellipse at 20% 50%, rgba(200,169,126,0.06) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(196,122,90,0.04) 0%, transparent 60%), #1a1714",
      padding: "24px",
    }}>
      {/* Decorative orbs */}
      <div style={{ position: "fixed", top: "10%", left: "5%", width: 300, height: 300, borderRadius: "50%", background: "radial-gradient(circle, rgba(200,169,126,0.08) 0%, transparent 70%)", pointerEvents: "none" }} />
      <div style={{ position: "fixed", bottom: "10%", right: "10%", width: 400, height: 400, borderRadius: "50%", background: "radial-gradient(circle, rgba(196,122,90,0.06) 0%, transparent 70%)", pointerEvents: "none" }} />

      <div className="glass animate-slide-up" style={{ width: "100%", maxWidth: 420, padding: "48px 40px" }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16,
            background: "linear-gradient(135deg, #c8a97e 0%, #8b6b4a 100%)",
            display: "flex", alignItems: "center", justifyContent: "center",
            margin: "0 auto 16px",
            boxShadow: "0 0 32px rgba(200,169,126,0.4)",
          }}>
            <Zap size={26} color="#1a1714" strokeWidth={2.5} />
          </div>
          <h1 style={{ fontSize: "1.75rem", fontWeight: 700, color: "#f0e8dc", letterSpacing: "-0.02em", marginBottom: 6 }}>
            Welcome back
          </h1>
          <div style={{ color: "#7a6e63", fontSize: "0.875rem" }}>Sign in to your SocialAI account</div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <label style={{ display: "block", fontSize: "0.8rem", color: "#a89b8c", marginBottom: 6, fontWeight: 500 }}>Email</label>
            <div style={{ position: "relative" }}>
              <Mail size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#7a6e63" }} />
              <input className="input-clay" type="email" placeholder="you@example.com" value={email}
                onChange={(e) => setEmail(e.target.value)} required style={{ paddingLeft: 36 }}
                suppressHydrationWarning />
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontSize: "0.8rem", color: "#a89b8c", marginBottom: 6, fontWeight: 500 }}>Password</label>
            <div style={{ position: "relative" }}>
              <Lock size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#7a6e63" }} />
              <input className="input-clay" type={showPass ? "text" : "password"} placeholder="••••••••" value={password}
                onChange={(e) => setPassword(e.target.value)} required style={{ paddingLeft: 36, paddingRight: 40 }}
                suppressHydrationWarning />
              <button type="button" onClick={() => setShowPass(!showPass)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#7a6e63", display: "flex" }}>
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn-primary" disabled={loading} style={{ width: "100%", justifyContent: "center", marginTop: 8, padding: "13px" }}>
            {loading ? <><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" opacity={0.3}/><path d="M4 12a8 8 0 018-8v8H4z" fill="currentColor"/></svg>Signing in...</> : "Sign In"}
          </button>
        </form>

        <div className="divider" />
        <div style={{ textAlign: "center", fontSize: "0.875rem", color: "#7a6e63" }}>
          Don&apos;t have an account?{" "}
          <Link href="/signup" style={{ color: "#c8a97e", textDecoration: "none", fontWeight: 600 }}>Create one →</Link>
        </div>
      </div>
    </div>
  );
}
