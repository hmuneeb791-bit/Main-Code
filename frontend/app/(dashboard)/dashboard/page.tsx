"use client";
import { useAuth } from "@/lib/auth";
import { useState, useEffect } from "react";
import { Radar, Sparkles, Image, Palette, BookMarked, TrendingUp, Clock, CheckCircle } from "lucide-react";
import Link from "next/link";
import { draftsAPI, newsAPI } from "@/lib/api";

const modules = [
  { href: "/news",    label: "News Radar",      icon: Radar,     desc: "Discover trending news with AI summaries",         color: "#c8a97e" },
  { href: "/content", label: "Content Factory",  icon: Sparkles,  desc: "Generate AI images and captions from news",        color: "#c47a5a" },
  { href: "/caption", label: "Caption Master",   icon: Image,     desc: "Vision AI captions for your media uploads",        color: "#7a9b8a" },
  { href: "/studio",  label: "Design Studio",    icon: Palette,   desc: "Agent-based creative design with logo support",    color: "#a88060" },
  { href: "/drafts",  label: "Drafts & Schedule",icon: BookMarked,desc: "Preview, edit, and schedule all your posts",       color: "#c8a340" },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const [stats, setStats] = useState({ scheduled: 0, published: 0, newsFetched: 0 });
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [statsRes, newsRes] = await Promise.allSettled([
          draftsAPI.stats(),
          newsAPI.history(),
        ]);
        const statsData = statsRes.status === "fulfilled" ? statsRes.value.data : { scheduled: 0, published: 0 };
        const news      = newsRes.status  === "fulfilled" ? newsRes.value.data  : [];
        setStats({
          scheduled:   statsData.scheduled,
          published:   statsData.published,
          newsFetched: (news as any[]).length,
        });
      } catch {/* silently ignore */}
      finally { setStatsLoading(false); }
    };
    fetchStats();
  }, []);

  const statRows = [
    { label: "Posts Scheduled", value: stats.scheduled,  icon: Clock,       color: "#c8a97e" },
    { label: "Posts Published", value: stats.published,  icon: CheckCircle, color: "#6aab7a" },
    { label: "News Fetched",    value: stats.newsFetched,icon: TrendingUp,  color: "#7a9b8a" },
  ];

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div style={{ marginBottom: 40 }}>
        <div style={{ fontSize: "0.8rem", color: "#7a6e63", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 6 }}>
          {greeting} 👋
        </div>
        <h1 className="section-title" style={{ fontSize: "2rem" }}>
          Welcome back, <span className="text-gold-gradient">{user?.username}</span>
        </h1>
        <p className="section-subtitle">Your AI-powered social media command center</p>
      </div>

      {/* Stats row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 40 }}>
        {statRows.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="glass" style={{ padding: "24px", display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: `${color}18`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Icon size={20} color={color} />
            </div>
            <div>
              <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "#f0e8dc" }}>
                {statsLoading
                  ? <span className="shimmer" style={{ display: "inline-block", width: 28, height: 24, borderRadius: 4, verticalAlign: "middle" }} />
                  : value
                }
              </div>
              <div style={{ fontSize: "0.75rem", color: "#7a6e63", marginTop: 2 }}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Modules grid */}
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: "1.1rem", fontWeight: 600, color: "#a89b8c", marginBottom: 20, letterSpacing: "-0.01em" }}>
          Feature Modules
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
          {modules.map(({ href, label, icon: Icon, desc, color }) => (
            <Link key={href} href={href} style={{ textDecoration: "none" }}>
              <div className="glass glass-hover" style={{ padding: "24px", height: "100%" }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 14,
                  background: `${color}18`,
                  border: `1px solid ${color}30`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  marginBottom: 16,
                }}>
                  <Icon size={22} color={color} />
                </div>
                <div style={{ fontWeight: 600, color: "#f0e8dc", fontSize: "0.95rem", marginBottom: 6 }}>{label}</div>
                <div style={{ fontSize: "0.8rem", color: "#7a6e63", lineHeight: 1.5 }}>{desc}</div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Quick tip */}
      <div className="glass-sm" style={{ padding: "20px 24px", marginTop: 32, display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: "rgba(200,169,126,0.12)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Sparkles size={18} color="#c8a97e" />
        </div>
        <div>
          <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#f0e8dc", marginBottom: 2 }}>Quick Start</div>
          <div style={{ fontSize: "0.78rem", color: "#7a6e63" }}>
            Go to <Link href="/settings" style={{ color: "#c8a97e", textDecoration: "none" }}>Settings → API Vault</Link> to add your OpenAI, SocialPilot, and news API keys before generating content.
          </div>
        </div>
      </div>
    </div>
  );
}
