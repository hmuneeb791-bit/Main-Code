"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import {
  LayoutDashboard, Radar, Sparkles, Image, Palette,
  BookMarked, Settings, LogOut, Zap,
} from "lucide-react";

const navItems = [
  { href: "/dashboard", label: "Dashboard",     icon: LayoutDashboard },
  { href: "/news",      label: "News Radar",    icon: Radar },
  { href: "/content",   label: "Content Factory", icon: Sparkles },
  { href: "/caption",   label: "Caption Master", icon: Image },
  { href: "/studio",    label: "Design Studio", icon: Palette },
  { href: "/drafts",    label: "Drafts & Schedule", icon: BookMarked },
  { href: "/settings",  label: "Settings",      icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <aside style={{
      width: 240,
      minHeight: "100vh",
      background: "linear-gradient(180deg, #201e19 0%, #1a1714 100%)",
      borderRight: "1px solid rgba(255,245,235,0.06)",
      display: "flex",
      flexDirection: "column",
      padding: "0",
      position: "fixed",
      top: 0,
      left: 0,
      zIndex: 50,
    }}>
      {/* Logo */}
      <div style={{ padding: "28px 24px 20px", borderBottom: "1px solid rgba(255,245,235,0.06)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: "linear-gradient(135deg, #c8a97e 0%, #8b6b4a 100%)",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 0 16px rgba(200,169,126,0.4)",
          }}>
            <Zap size={18} color="#1a1714" strokeWidth={2.5} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: "1rem", color: "#f0e8dc", letterSpacing: "-0.01em" }}>SocialAI</div>
            <div style={{ fontSize: "0.65rem", color: "#7a6e63", letterSpacing: "0.1em", textTransform: "uppercase" }}>Pro Platform</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: "16px 12px", display: "flex", flexDirection: "column", gap: 4 }}>
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link key={href} href={href} style={{
              display: "flex", alignItems: "center", gap: 10,
              padding: "10px 12px", borderRadius: 10,
              textDecoration: "none",
              background: active ? "linear-gradient(135deg, rgba(200,169,126,0.15) 0%, rgba(200,169,126,0.08) 100%)" : "transparent",
              border: active ? "1px solid rgba(200,169,126,0.2)" : "1px solid transparent",
              color: active ? "#c8a97e" : "#7a6e63",
              fontSize: "0.85rem", fontWeight: active ? 600 : 400,
              transition: "all 0.2s ease",
            }}
            onMouseEnter={(e) => { if (!active) { (e.currentTarget as HTMLElement).style.color = "#a89b8c"; (e.currentTarget as HTMLElement).style.background = "rgba(255,245,235,0.04)"; }}}
            onMouseLeave={(e) => { if (!active) { (e.currentTarget as HTMLElement).style.color = "#7a6e63"; (e.currentTarget as HTMLElement).style.background = "transparent"; }}}
            >
              <Icon size={16} strokeWidth={active ? 2.5 : 2} />
              {label}
              {active && <div style={{ marginLeft: "auto", width: 4, height: 4, borderRadius: "50%", background: "#c8a97e" }} />}
            </Link>
          );
        })}
      </nav>

      {/* User footer */}
      <div style={{ padding: "16px 12px", borderTop: "1px solid rgba(255,245,235,0.06)" }}>
        <div style={{
          display: "flex", alignItems: "center", gap: 10,
          padding: "10px 12px", borderRadius: 10,
          background: "rgba(255,245,235,0.03)",
          border: "1px solid rgba(255,245,235,0.06)",
          marginBottom: 8,
        }}>
          <div style={{
            width: 32, height: 32, borderRadius: "50%",
            background: "linear-gradient(135deg, #c8a97e 0%, #8b6b4a 100%)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "0.75rem", fontWeight: 700, color: "#1a1714",
            flexShrink: 0,
          }}>
            {user?.username?.[0]?.toUpperCase() || "U"}
          </div>
          <div style={{ overflow: "hidden" }}>
            <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "#f0e8dc", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {user?.username || "User"}
            </div>
            <div style={{ fontSize: "0.65rem", color: "#7a6e63", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {user?.email || ""}
            </div>
          </div>
        </div>
        <button onClick={logout} style={{
          width: "100%", display: "flex", alignItems: "center", gap: 10,
          padding: "9px 12px", borderRadius: 10, border: "1px solid transparent",
          background: "transparent", color: "#7a6e63", fontSize: "0.85rem",
          cursor: "pointer", transition: "all 0.2s ease",
        }}
        onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = "#c46a5a"; (e.currentTarget as HTMLElement).style.background = "rgba(196,106,90,0.08)"; }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = "#7a6e63"; (e.currentTarget as HTMLElement).style.background = "transparent"; }}
        >
          <LogOut size={16} /> Sign Out
        </button>
      </div>
    </aside>
  );
}
