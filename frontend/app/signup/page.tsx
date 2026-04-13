"use client";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import Link from "next/link";
import { Mail, Lock, User, Zap, Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";

export default function SignupPage() {
  const { signup } = useAuth();
  const [form, setForm] = useState({ email: "", username: "", password: "" });
  const [loading, setLoading]   = useState(false);
  const [showPass, setShowPass] = useState(false);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password.length < 6) { toast.error("Password must be at least 6 characters"); return; }
    setLoading(true);
    try {
      await signup(form.email, form.username, form.password);
      toast.success("Account created! Welcome to SocialAI 🎉");
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: "radial-gradient(ellipse at 80% 50%, rgba(200,169,126,0.06) 0%, transparent 60%), radial-gradient(ellipse at 20% 80%, rgba(122,155,138,0.04) 0%, transparent 60%), #1a1714",
      padding: "24px",
    }}>
      <div style={{ position: "fixed", top: "20%", right: "8%", width: 350, height: 350, borderRadius: "50%", background: "radial-gradient(circle, rgba(200,169,126,0.07) 0%, transparent 70%)", pointerEvents: "none" }} />

      <div className="glass animate-slide-up" style={{ width: "100%", maxWidth: 440, padding: "48px 40px" }}>
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16,
            background: "linear-gradient(135deg, #c8a97e 0%, #8b6b4a 100%)",
            display: "flex", alignItems: "center", justifyContent: "center",
            margin: "0 auto 16px", boxShadow: "0 0 32px rgba(200,169,126,0.4)",
          }}>
            <Zap size={26} color="#1a1714" strokeWidth={2.5} />
          </div>
          <h1 style={{ fontSize: "1.75rem", fontWeight: 700, color: "#f0e8dc", letterSpacing: "-0.02em", marginBottom: 6 }}>
            Get Started
          </h1>
          <div style={{ color: "#7a6e63", fontSize: "0.875rem" }}>Create your free SocialAI account</div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {[
            { key: "email",    label: "Email",    icon: Mail,  type: "email",    placeholder: "you@example.com" },
            { key: "username", label: "Username", icon: User,  type: "text",     placeholder: "coolcreator" },
          ].map(({ key, label, icon: Icon, type, placeholder }) => (
            <div key={key}>
              <label style={{ display: "block", fontSize: "0.8rem", color: "#a89b8c", marginBottom: 6, fontWeight: 500 }}>{label}</label>
              <div style={{ position: "relative" }}>
                <Icon size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#7a6e63" }} />
                <input className="input-clay" type={type} placeholder={placeholder}
                  value={(form as any)[key]} onChange={set(key)} required style={{ paddingLeft: 36 }}
                  suppressHydrationWarning />
              </div>
            </div>
          ))}

          <div>
            <label style={{ display: "block", fontSize: "0.8rem", color: "#a89b8c", marginBottom: 6, fontWeight: 500 }}>Password</label>
            <div style={{ position: "relative" }}>
              <Lock size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#7a6e63" }} />
              <input className="input-clay" type={showPass ? "text" : "password"} placeholder="Min 6 characters"
                value={form.password} onChange={set("password")} required style={{ paddingLeft: 36, paddingRight: 40 }}
                suppressHydrationWarning />
              <button type="button" onClick={() => setShowPass(!showPass)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#7a6e63", display: "flex" }}>
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn-primary" disabled={loading} style={{ width: "100%", justifyContent: "center", marginTop: 8, padding: "13px" }}>
            {loading ? "Creating account..." : "Create Account →"}
          </button>
        </form>

        <div className="divider" />
        <div style={{ textAlign: "center", fontSize: "0.875rem", color: "#7a6e63" }}>
          Already have an account?{" "}
          <Link href="/login" style={{ color: "#c8a97e", textDecoration: "none", fontWeight: 600 }}>Sign in →</Link>
        </div>
      </div>
    </div>
  );
}
