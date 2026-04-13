"use client";
import { useState, useEffect } from "react";
import { draftsAPI } from "@/lib/api";
import { BookMarked, Send, Calendar, Wand2, RotateCcw, Trash2, Edit2, Clock, CheckCircle, XCircle, FileText } from "lucide-react";
import toast from "react-hot-toast";
import { format } from "date-fns";

interface Draft { id: number; image_url?: string; caption?: string; source_url?: string; platform: string; status: string; scheduled_at?: string; created_at: string; }
interface Log   { id: number; draft_id: number; status: string; published_at?: string; error_message?: string; }

const STATUS_TABS = ["All", "draft", "scheduled", "published", "failed"];

export default function DraftsPage() {
  const [drafts, setDrafts]     = useState<Draft[]>([]);
  const [logs, setLogs]         = useState<Log[]>([]);
  const [tab, setTab]           = useState("All");
  const [activeTab, setActiveTab] = useState<"drafts" | "history">("drafts");
  const [loading, setLoading]   = useState(true);
  const [selected, setSelected] = useState<Draft | null>(null);
  const [scheduleAt, setScheduleAt] = useState("");
  const [editCaption, setEditCaption] = useState("");
  const [editPlatform, setEditPlatform] = useState("twitter");
  const [scheduling, setScheduling]   = useState(false);
  const [publishing, setPublishing]   = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [dr, lg] = await Promise.all([draftsAPI.list(), draftsAPI.history()]);
      setDrafts(dr.data);
      setLogs(lg.data);
    } catch { toast.error("Failed to load drafts"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const filtered = tab === "All" ? drafts : drafts.filter(d => d.status === tab);

  const publishNow = async (id: number) => {
    setPublishing(true);
    try { await draftsAPI.publishNow(id); toast.success("Published!"); await load(); } 
    catch (e: any) { toast.error(e.response?.data?.detail || "Publish failed"); }
    finally { setPublishing(false); }
  };

  const schedule = async (id: number) => {
    if (!scheduleAt) { toast.error("Pick a date/time"); return; }
    setScheduling(true);
    try {
      const utc = new Date(scheduleAt).toISOString();
      await draftsAPI.schedule(id, utc);
      toast.success("Scheduled!"); await load(); setSelected(null);
    } catch (e: any) { toast.error(e.response?.data?.detail || "Schedule failed"); }
    finally { setScheduling(false); }
  };

  const aiSchedule = async (id: number) => {
    setScheduling(true);
    try {
      const r = await draftsAPI.aiSchedule(id);
      const utcStr = r.data.scheduled_at_utc;
      const friendly = utcStr
        ? new Date(utcStr).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
        : "AI-chosen time";
      toast.success(`🤖 AI scheduled for ${friendly}`);
      await load();
    } catch (e: any) { toast.error(e.response?.data?.detail || "AI schedule failed"); }
    finally { setScheduling(false); }
  };

  const deleteDraft = async (id: number) => {
    try { await draftsAPI.delete(id); toast.success("Deleted"); setSelected(null); await load(); }
    catch { toast.error("Delete failed"); }
  };

  const repost = async (id: number) => {
    try { await draftsAPI.repost(id); toast.success("Reposted to Drafts!"); await load(); }
    catch { toast.error("Repost failed"); }
  };

  const saveEdit = async (id: number) => {
    try { await draftsAPI.update(id, { caption: editCaption, platform: editPlatform }); toast.success("Saved!"); await load(); setSelected(null); }
    catch { toast.error("Save failed"); }
  };

  const StatusBadge = ({ s }: { s: string }) => (
    <span className={`badge badge-${s}`} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
      {s === "published" && <CheckCircle size={10} />}
      {s === "failed" && <XCircle size={10} />}
      {s === "scheduled" && <Clock size={10} />}
      {s}
    </span>
  );

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: "0.75rem", color: "#7a6e63", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 6 }}>Module 5</div>
        <h1 className="section-title">Drafts & Scheduling</h1>
        <p className="section-subtitle">Preview, edit, and publish all your posts</p>
      </div>

      {/* Top tabs */}
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {(["drafts","history"] as const).map(t => (
          <button key={t} onClick={() => setActiveTab(t)} style={{
            padding: "8px 18px", borderRadius: 8, border: "1px solid",
            borderColor: activeTab === t ? "rgba(200,169,126,0.4)" : "rgba(255,245,235,0.08)",
            background: activeTab === t ? "rgba(200,169,126,0.12)" : "transparent",
            color: activeTab === t ? "#c8a97e" : "#7a6e63",
            cursor: "pointer", fontSize: "0.85rem", fontWeight: activeTab === t ? 600 : 400,
            transition: "all 0.2s", display: "flex", alignItems: "center", gap: 6,
          }}>
            {t === "drafts" ? <BookMarked size={14} /> : <FileText size={14} />}
            {t === "drafts" ? "Drafts" : "Publish History"}
          </button>
        ))}
      </div>

      {activeTab === "drafts" ? (
        <div style={{ display: "grid", gridTemplateColumns: selected ? "1fr 380px" : "1fr", gap: 20 }}>
          {/* Draft list */}
          <div>
            {/* Status filter */}
            <div style={{ display: "flex", gap: 6, marginBottom: 16, flexWrap: "wrap" }}>
              {STATUS_TABS.map(s => (
                <button key={s} onClick={() => setTab(s)} style={{
                  padding: "5px 14px", borderRadius: 999, border: "1px solid",
                  borderColor: tab === s ? "rgba(200,169,126,0.4)" : "rgba(255,245,235,0.08)",
                  background: tab === s ? "rgba(200,169,126,0.12)" : "transparent",
                  color: tab === s ? "#c8a97e" : "#7a6e63", cursor: "pointer", fontSize: "0.78rem",
                  fontWeight: tab === s ? 600 : 400, transition: "all 0.2s",
                }}>{s === "All" ? `All (${drafts.length})` : s}</button>
              ))}
            </div>

            {loading ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 14 }}>
                {[...Array(6)].map((_, i) => <div key={i} className="glass shimmer" style={{ height: 200, borderRadius: 12 }} />)}
              </div>
            ) : filtered.length === 0 ? (
              <div style={{ textAlign: "center", padding: "60px 0", color: "#7a6e63" }}>
                <BookMarked size={48} style={{ margin: "0 auto 16px", color: "#3d3830" }} />
                <div style={{ fontWeight: 600, marginBottom: 6 }}>No drafts here</div>
                <div style={{ fontSize: "0.85rem" }}>Create content in News Radar or Content Factory</div>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 14 }}>
                {filtered.map(d => (
                  <div key={d.id} className="glass glass-hover" style={{ padding: "0", overflow: "hidden", cursor: "pointer" }} onClick={() => { setSelected(d); setEditCaption(d.caption || ""); setEditPlatform(d.platform || "twitter"); }}>
                    {d.image_url ? (
                      <img src={d.image_url} alt="" style={{ width: "100%", height: 140, objectFit: "cover" }} />
                    ) : (
                      <div style={{ width: "100%", height: 140, background: "rgba(255,245,235,0.04)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <BookMarked size={32} color="#3d3830" />
                      </div>
                    )}
                    <div style={{ padding: "14px" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                        <StatusBadge s={d.status} />
                        <span style={{ fontSize: "0.7rem", color: "#7a6e63", textTransform: "capitalize" }}>{d.platform}</span>
                      </div>
                      <p style={{ fontSize: "0.78rem", color: "#a89b8c", lineHeight: 1.4, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" as any }}>
                        {d.caption || "No caption"}
                      </p>
                      {d.scheduled_at && (
                        <div style={{ marginTop: 6, display: "flex", alignItems: "center", gap: 4 }}>
                          <Clock size={10} color="#7a9b8a" />
                          <span style={{ fontSize: "0.68rem", color: "#7a9b8a" }}>{format(new Date(d.scheduled_at), "MMM d, HH:mm")} UTC</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Detail panel */}
          {selected && (
            <div className="glass" style={{ padding: "24px", height: "fit-content", position: "sticky", top: 20 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <h3 style={{ fontWeight: 700, color: "#f0e8dc", fontSize: "0.95rem" }}>Draft #{selected.id}</h3>
                <button onClick={() => setSelected(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "#7a6e63", fontSize: "1.2rem" }}>×</button>
              </div>

              {selected.image_url && <img src={selected.image_url} alt="" style={{ width: "100%", borderRadius: 10, marginBottom: 12, objectFit: "cover", maxHeight: 200 }} />}

              <div style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                  <label style={{ fontSize: "0.75rem", color: "#a89b8c", fontWeight: 500 }}>Platform</label>
                  <Edit2 size={12} color="#7a6e63" />
                </div>
                <select className="input-clay" value={editPlatform} onChange={e => setEditPlatform(e.target.value)} style={{ marginBottom: 12, fontSize: "0.8rem", textTransform: "capitalize", background: "rgba(255,245,235,0.04)", color: "#f0e8dc" }}>
                  {["twitter", "instagram", "facebook", "linkedin"].map(p => <option key={p} value={p}>{p}</option>)}
                </select>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                  <label style={{ fontSize: "0.75rem", color: "#a89b8c", fontWeight: 500 }}>Caption</label>
                  <Edit2 size={12} color="#7a6e63" />
                </div>
                <textarea className="input-clay" value={editCaption} onChange={e => setEditCaption(e.target.value)} style={{ minHeight: 100, resize: "vertical", fontSize: "0.8rem" }} />
                <button className="btn-ghost" onClick={() => saveEdit(selected.id)} style={{ width: "100%", justifyContent: "center", marginTop: 6, fontSize: "0.8rem", padding: "8px" }}>Save Edits</button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <button className="btn-primary" onClick={() => publishNow(selected.id)} disabled={publishing} style={{ width: "100%", justifyContent: "center" }}>
                  <Send size={14} /> {publishing ? "Publishing..." : "Publish Now"}
                </button>

                <div style={{ border: "1px solid rgba(255,245,235,0.08)", borderRadius: 10, padding: "12px", display: "flex", flexDirection: "column", gap: 8 }}>
                  <label style={{ fontSize: "0.75rem", color: "#a89b8c", fontWeight: 500 }}>Manual Schedule (your local time)</label>
                  <input type="datetime-local" className="input-clay" value={scheduleAt} onChange={e => setScheduleAt(e.target.value)}
                    style={{ colorScheme: "dark", fontSize: "0.8rem" }} />
                  <button className="btn-ghost" onClick={() => schedule(selected.id)} disabled={scheduling} style={{ width: "100%", justifyContent: "center", fontSize: "0.8rem", padding: "8px" }}>
                    <Calendar size={14} /> {scheduling ? "Scheduling..." : "Schedule"}
                  </button>
                </div>

                <button className="btn-ghost" onClick={() => aiSchedule(selected.id)} disabled={scheduling} style={{ width: "100%", justifyContent: "center", fontSize: "0.8rem", background: "rgba(122,155,138,0.08)", borderColor: "rgba(122,155,138,0.25)", color: "#7a9b8a" }}>
                  <Wand2 size={14} /> AI Optimal Time
                </button>

                <button className="btn-danger" onClick={() => deleteDraft(selected.id)} style={{ width: "100%", justifyContent: "center", fontSize: "0.8rem", padding: "8px" }}>
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Publish History */
        <div className="glass" style={{ padding: "24px" }}>
          <h3 style={{ fontWeight: 600, color: "#f0e8dc", fontSize: "0.95rem", marginBottom: 20 }}>Publish History</h3>
          {logs.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 0", color: "#7a6e63" }}>No history yet</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {logs.map(log => (
                <div key={log.id} className="glass-sm" style={{ padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    {log.status === "published" ? <CheckCircle size={16} color="#6aab7a" /> : <XCircle size={16} color="#c46a5a" />}
                    <div>
                      <div style={{ fontSize: "0.82rem", color: "#f0e8dc", fontWeight: 500 }}>Draft #{log.draft_id}</div>
                      {log.error_message && <div style={{ fontSize: "0.72rem", color: "#c46a5a", marginTop: 2 }}>{log.error_message}</div>}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    {log.published_at && <span style={{ fontSize: "0.72rem", color: "#7a6e63" }}>{format(new Date(log.published_at), "MMM d HH:mm")}</span>}
                    <button className="btn-ghost" onClick={() => repost(log.draft_id)} style={{ padding: "5px 10px", fontSize: "0.72rem" }}>
                      <RotateCcw size={12} /> Repost
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
