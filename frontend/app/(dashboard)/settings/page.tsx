"use client";
import { useState, useEffect } from "react";
import { settingsAPI } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Key, User, Trash2, ExternalLink, Eye, EyeOff, Check, Shield } from "lucide-react";
import toast from "react-hot-toast";

const SERVICES = [
  { key: "openai",  label: "OpenAI",   desc: "GPT-4o & DALL-E image generation",       link: "https://platform.openai.com/api-keys",   color: "#c8a97e" },
  { key: "socialpilot", label: "SocialPilot", desc: "Digital marketing tool for scheduling and publishing", link: "https://v1.socialpilot.co/settings/api", color: "#7a9b8a" },
  { key: "tavily",  label: "Tavily",   desc: "AI-powered news search",                 link: "https://app.tavily.com/",                 color: "#c47a5a" },
  { key: "newsapi", label: "NewsAPI",  desc: "Real-time news articles",                link: "https://newsapi.org/register",            color: "#a88060" },
  { key: "serp",    label: "SerpAPI",  desc: "Google News search results",             link: "https://serpapi.com/dashboard",           color: "#c8a340" },
];

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const [savedKeys, setSavedKeys]   = useState<Record<string, string>>({});
  const [inputs, setInputs]         = useState<Record<string, string>>({});
  const [showKey, setShowKey]       = useState<Record<string, boolean>>({});
  const [saving, setSaving]         = useState<Record<string, boolean>>({});
  const [profile, setProfile]       = useState({ username: user?.username || "", email: user?.email || "", password: "" });
  const [savingProfile, setSavingProfile] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    settingsAPI.getKeys().then(r => setSavedKeys(r.data.keys)).catch(() => {});
  }, []);

  const saveKey = async (service: string) => {
    const val = inputs[service]?.trim();
    if (!val) { toast.error("Enter an API key"); return; }
    setSaving(s => ({ ...s, [service]: true }));
    try {
      await settingsAPI.upsertKey(service, val);
      setSavedKeys(prev => ({ ...prev, [service]: val.slice(0,4) + "***" + val.slice(-4) }));
      setInputs(prev => ({ ...prev, [service]: "" }));
      toast.success(`${service} key saved!`);
    } catch { toast.error("Failed to save key"); }
    finally { setSaving(s => ({ ...s, [service]: false })); }
  };

  const deleteKey = async (service: string) => {
    try { await settingsAPI.deleteKey(service); setSavedKeys(prev => { const n = {...prev}; delete n[service]; return n; }); toast.success(`${service} key removed`); }
    catch { toast.error("Remove failed"); }
  };

  const saveProfile = async () => {
    setSavingProfile(true);
    try {
      const payload: any = {};
      if (profile.username !== user?.username) payload.username = profile.username;
      if (profile.email !== user?.email)       payload.email    = profile.email;
      if (profile.password)                    payload.password = profile.password;
      if (!Object.keys(payload).length) { toast("Nothing changed"); setSavingProfile(false); return; }
      await settingsAPI.updateProfile(payload);
      toast.success("Profile updated!");
      setProfile(p => ({ ...p, password: "" }));
    } catch (e: any) { toast.error(e.response?.data?.detail || "Update failed"); }
    finally { setSavingProfile(false); }
  };

  const deleteAccount = async () => {
    try { await settingsAPI.deleteAccount(); logout(); toast.success("Account deleted"); }
    catch { toast.error("Delete failed"); }
  };

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: "0.75rem", color: "#7a6e63", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 6 }}>Module 6</div>
        <h1 className="section-title">Settings & API Vault</h1>
        <p className="section-subtitle">Manage your API keys and account preferences</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: 24 }}>
        {/* API Vault */}
        <div>
          <div className="glass" style={{ padding: "28px", marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 24 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: "rgba(200,169,126,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Shield size={18} color="#c8a97e" />
              </div>
              <div>
                <div style={{ fontWeight: 700, color: "#f0e8dc", fontSize: "1rem" }}>API Key Vault</div>
                <div style={{ fontSize: "0.75rem", color: "#7a6e63" }}>Keys are AES-encrypted in the database</div>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {SERVICES.map(({ key, label, desc, link, color }) => (
                <div key={key} style={{ borderBottom: "1px solid rgba(255,245,235,0.06)", paddingBottom: 20 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ width: 32, height: 32, borderRadius: 8, background: `${color}18`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <Key size={14} color={color} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, color: "#f0e8dc", fontSize: "0.875rem" }}>{label}</div>
                        <div style={{ fontSize: "0.72rem", color: "#7a6e63" }}>{desc}</div>
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      {savedKeys[key] && (
                        <span style={{ fontSize: "0.72rem", color: "#6aab7a", background: "rgba(106,171,122,0.12)", padding: "3px 8px", borderRadius: 6, display: "flex", alignItems: "center", gap: 4 }}>
                          <Check size={10} /> Connected
                        </span>
                      )}
                      <a href={link} target="_blank" rel="noopener noreferrer" style={{ fontSize: "0.72rem", color: "#7a6e63", display: "flex", alignItems: "center", gap: 3, textDecoration: "none" }}
                        onMouseEnter={e => (e.currentTarget.style.color = "#c8a97e")} onMouseLeave={e => (e.currentTarget.style.color = "#7a6e63")}>
                        Get Key <ExternalLink size={10} />
                      </a>
                    </div>
                  </div>

                  {savedKeys[key] && (
                    <div style={{ background: "rgba(255,245,235,0.03)", border: "1px solid rgba(255,245,235,0.06)", borderRadius: 8, padding: "8px 12px", marginBottom: 8, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <span style={{ fontSize: "0.8rem", color: "#a89b8c", fontFamily: "monospace" }}>{savedKeys[key]}</span>
                      <button onClick={() => deleteKey(key)} style={{ background: "none", border: "none", cursor: "pointer", color: "#c46a5a", display: "flex" }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}

                  <div style={{ display: "flex", gap: 8 }}>
                    <div style={{ position: "relative", flex: 1 }}>
                      <input className="input-clay" type={showKey[key] ? "text" : "password"}
                        placeholder={savedKeys[key] ? "Enter new key to update..." : `Paste your ${label} API key...`}
                        value={inputs[key] || ""} onChange={e => setInputs(p => ({ ...p, [key]: e.target.value }))}
                        onKeyDown={e => e.key === "Enter" && saveKey(key)}
                        style={{ paddingRight: 40, fontFamily: "monospace", fontSize: "0.82rem" }} />
                      <button type="button" onClick={() => setShowKey(p => ({ ...p, [key]: !p[key] }))} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#7a6e63", display: "flex" }}>
                        {showKey[key] ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                    <button className="btn-primary" onClick={() => saveKey(key)} disabled={saving[key] || !inputs[key]?.trim()}
                      style={{ padding: "10px 16px", fontSize: "0.82rem", whiteSpace: "nowrap" }}>
                      {saving[key] ? "Saving..." : "Save"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Profile panel */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="glass" style={{ padding: "24px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: "rgba(200,169,126,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <User size={18} color="#c8a97e" />
              </div>
              <div style={{ fontWeight: 700, color: "#f0e8dc", fontSize: "0.95rem" }}>Profile</div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {[
                { key: "username", label: "Username", type: "text" },
                { key: "email",    label: "Email",    type: "email" },
                { key: "password", label: "New Password", type: "password", placeholder: "Leave blank to keep current" },
              ].map(({ key, label, type, placeholder }) => (
                <div key={key}>
                  <label style={{ fontSize: "0.75rem", color: "#a89b8c", display: "block", marginBottom: 5 }}>{label}</label>
                  <input className="input-clay" type={type} value={(profile as any)[key]} placeholder={placeholder}
                    onChange={e => setProfile(p => ({ ...p, [key]: e.target.value }))} />
                </div>
              ))}
              <button className="btn-primary" onClick={saveProfile} disabled={savingProfile} style={{ width: "100%", justifyContent: "center", marginTop: 4 }}>
                {savingProfile ? "Saving..." : "Update Profile"}
              </button>
            </div>
          </div>

          {/* Danger zone */}
          <div className="glass" style={{ padding: "24px", border: "1px solid rgba(196,106,90,0.2)" }}>
            <div style={{ fontWeight: 600, color: "#c46a5a", fontSize: "0.9rem", marginBottom: 8 }}>Danger Zone</div>
            <div style={{ fontSize: "0.78rem", color: "#7a6e63", marginBottom: 14 }}>Permanently delete your account and all data. This cannot be undone.</div>
            {!showDeleteConfirm ? (
              <button className="btn-danger" onClick={() => setShowDeleteConfirm(true)} style={{ width: "100%", justifyContent: "center", fontSize: "0.82rem", padding: "10px" }}>
                <Trash2 size={14} /> Delete Account
              </button>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ fontSize: "0.8rem", color: "#c46a5a", textAlign: "center", padding: "8px", background: "rgba(196,106,90,0.08)", borderRadius: 8 }}>Are you absolutely sure?</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn-ghost" onClick={() => setShowDeleteConfirm(false)} style={{ flex: 1, justifyContent: "center" }}>Cancel</button>
                  <button className="btn-danger" onClick={deleteAccount} style={{ flex: 1, justifyContent: "center" }}>Yes, Delete</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
