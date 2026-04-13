"use client";
import { useAuth } from "@/lib/auth";
import Sidebar from "@/components/layout/Sidebar";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#1a1714" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: "linear-gradient(135deg, #c8a97e, #8b6b4a)", margin: "0 auto 16px", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg className="animate-spin" width="24" height="24" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="#1a1714" strokeWidth="3" strokeOpacity="0.3"/>
              <path d="M12 2a10 10 0 0110 10" stroke="#1a1714" strokeWidth="3" strokeLinecap="round"/>
            </svg>
          </div>
          <div style={{ color: "#7a6e63", fontSize: "0.875rem" }}>Loading...</div>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar />
      <main style={{ marginLeft: 240, flex: 1, padding: "32px", minHeight: "100vh", background: "#1a1714" }}>
        {children}
      </main>
    </div>
  );
}
