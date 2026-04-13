"use client";
import { useState, useEffect, useRef } from "react";
import { newsAPI, draftsAPI } from "@/lib/api";
import { Search, Radar, Clock, ExternalLink, Sparkles, RefreshCw, StopCircle, Edit3 } from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";
import { useAppStore } from "@/store/useAppStore";

interface Article { title: string; url: string; source?: string; published_at?: string; snippet?: string; }
interface NewsResult { id: number; topic: string; articles: Article[]; summary?: string; created_at: string; }

export default function NewsPage() {
  const {
    newsTopic: topic, newsNumResults: numResults, newsResults: results,
    newsRadarTopic: radarTopic, newsRadarDuration: radarDuration, setStore
  } = useAppStore();

  const setTopic = (v: string | ((prev: string) => string)) => setStore({ newsTopic: typeof v === 'function' ? v(useAppStore.getState().newsTopic) : v });
  const setNumResults = (v: number | ((prev: number) => number)) => setStore({ newsNumResults: typeof v === 'function' ? v(useAppStore.getState().newsNumResults) : v });
  const setResults = (v: any[] | ((prev: any[]) => any[])) => setStore({ newsResults: typeof v === 'function' ? v(useAppStore.getState().newsResults) : v });
  const setRadarTopic = (v: string | ((prev: string) => string)) => setStore({ newsRadarTopic: typeof v === 'function' ? v(useAppStore.getState().newsRadarTopic) : v });
  const setRadarDuration = (v: number | ((prev: number) => number)) => setStore({ newsRadarDuration: typeof v === 'function' ? v(useAppStore.getState().newsRadarDuration) : v });

  const [loading, setLoading]           = useState(false);
  const [radarActive, setRadarActive]   = useState(false); // Do not persist active radar locally.
  const [timeLeft, setTimeLeft]         = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const search = async () => {
    if (!topic.trim()) { toast.error("Enter a topic"); return; }
    try {
      const r = await newsAPI.search(topic, numResults);
      setResults(prev => {
        const newResult = r.data;
        // Deduplicate articles within the new result vs existing ones
        const existingUrls = new Set(prev.flatMap(res => res.articles.map((a: any) => a.url)));
        newResult.articles = newResult.articles.filter((a: any) => !existingUrls.has(a.url));
        
        if (newResult.articles.length === 0 && prev.length > 0) {
           toast("No new unique articles found", { icon: "ℹ️" });
           return prev;
        }
        
        return [newResult, ...prev];
      });
      toast.success(`Found ${r.data.articles.length} unique articles!`);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Search failed");
    } finally { setLoading(false); }
  };

  const startRadar = () => {
    if (!radarTopic.trim()) { toast.error("Enter a radar topic"); return; }
    setTimeLeft(radarDuration);
    setRadarActive(true);
    toast.success("📡 Radar activated!");
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          setRadarActive(false);
          // Auto-fetch when timer hits 0
          newsAPI.search(radarTopic, numResults)
            .then(r => { 
                setResults(prevResults => {
                    const newResult = r.data;
                    const existingUrls = new Set(prevResults.flatMap(res => res.articles.map((a: any) => a.url)));
                    newResult.articles = newResult.articles.filter((a: any) => !existingUrls.has(a.url));
                    if (newResult.articles.length === 0) return prevResults;
                    return [newResult, ...prevResults];
                });
                toast.success("📡 Radar fetch complete!"); 
            })
            .catch(() => toast.error("Radar fetch failed"));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const stopRadar = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setRadarActive(false);
    setTimeLeft(0);
    toast("Radar stopped", { icon: "⏹" });
  };

  useEffect(() => { return () => { if (timerRef.current) clearInterval(timerRef.current); }; }, []);

  const formatTime = (s: number) => `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;

  const saveToDraft = async (a: Article) => {
    try {
      const draftContent = `${a.title}\n\n${a.snippet || ""}\n\nRead more: ${a.url}`;
      await draftsAPI.create({ caption: draftContent, source_url: a.url, platform: "twitter" });
      toast.success("Saved to Drafts!");
    } catch (e: any) {
      toast.error(e.response?.data?.detail || "Failed to save draft");
    }
  };

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: "0.75rem", color: "#7a6e63", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 6 }}>Module 1</div>
        <h1 className="section-title">News Radar</h1>
        <p className="section-subtitle">Discover trending news with AI-powered summaries</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 32 }}>
        {/* Manual Search */}
        <div className="glass" style={{ padding: "28px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: "rgba(200,169,126,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Search size={18} color="#c8a97e" />
            </div>
            <div>
              <div style={{ fontWeight: 600, color: "#f0e8dc", fontSize: "0.9rem" }}>Manual Search</div>
              <div style={{ fontSize: "0.75rem", color: "#7a6e63" }}>Search for any topic right now</div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <input className="input-clay" placeholder="e.g. AI breakthroughs, Tesla, climate change..." value={topic} onChange={e => setTopic(e.target.value)}
              onKeyDown={e => e.key === "Enter" && search()} />
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: "0.75rem", color: "#7a6e63", display: "block", marginBottom: 4 }}>Results</label>
                <select className="input-clay" value={numResults} onChange={e => setNumResults(+e.target.value)}
                  style={{ background: "rgba(255,245,235,0.04)", color: "#f0e8dc" }}>
                  {[3,5,10,15,20].map(n => <option key={n} value={n}>{n} articles</option>)}
                </select>
              </div>
              <button className="btn-primary" onClick={search} disabled={loading} style={{ alignSelf: "flex-end", whiteSpace: "nowrap" }}>
                {loading ? <RefreshCw size={14} className="animate-spin" /> : <Search size={14} />}
                {loading ? "Searching..." : "Search"}
              </button>
            </div>
          </div>
        </div>

        {/* Radar Mode */}
        <div className="glass" style={{ padding: "28px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: radarActive ? "rgba(106,171,122,0.15)" : "rgba(122,155,138,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Radar size={18} color={radarActive ? "#6aab7a" : "#7a9b8a"} className={radarActive ? "animate-pulse" : ""} />
            </div>
            <div>
              <div style={{ fontWeight: 600, color: "#f0e8dc", fontSize: "0.9rem" }}>Radar Mode</div>
              <div style={{ fontSize: "0.75rem", color: "#7a6e63" }}>Auto-fetch when timer hits zero</div>
            </div>
            {radarActive && (
              <div style={{ marginLeft: "auto", background: "rgba(106,171,122,0.12)", border: "1px solid rgba(106,171,122,0.3)", borderRadius: 8, padding: "4px 10px", display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#6aab7a", animation: "pulse 1s infinite" }} />
                <span style={{ fontSize: "0.75rem", color: "#6aab7a", fontWeight: 600 }}>LIVE</span>
              </div>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <input className="input-clay" placeholder="Radar topic..." value={radarTopic} onChange={e => setRadarTopic(e.target.value)} disabled={radarActive} />
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: "0.75rem", color: "#7a6e63", display: "block", marginBottom: 4 }}>Duration (seconds)</label>
                <input 
                  type="number" 
                  className="input-clay" 
                  value={radarDuration} 
                  onChange={e => setRadarDuration(Math.max(10, +e.target.value))} 
                  disabled={radarActive}
                  style={{ background: "rgba(255,245,235,0.04)", color: "#f0e8dc" }}
                  placeholder="Seconds..."
                />
              </div>
              {radarActive ? (
                <button className="btn-danger" onClick={stopRadar} style={{ alignSelf: "flex-end", whiteSpace: "nowrap" }}>
                  <StopCircle size={14} /> Stop
                </button>
              ) : (
                <button className="btn-primary" onClick={startRadar} style={{ alignSelf: "flex-end", whiteSpace: "nowrap", background: "linear-gradient(135deg, #7a9b8a 0%, #4a6b5a 100%)" }}>
                  <Radar size={14} /> Start
                </button>
              )}
            </div>
            {radarActive && (
              <div style={{ textAlign: "center", padding: "12px", background: "rgba(106,171,122,0.06)", borderRadius: 10, border: "1px solid rgba(106,171,122,0.15)" }}>
                <div style={{ fontSize: "2rem", fontWeight: 700, color: "#6aab7a", fontVariantNumeric: "tabular-nums" }}>{formatTime(timeLeft)}</div>
                <div style={{ fontSize: "0.75rem", color: "#7a6e63", marginTop: 2 }}>until auto-fetch for &ldquo;{radarTopic}&rdquo;</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Results */}
      {results.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {results.map((result) => (
            <div key={result.id} className="glass" style={{ padding: "28px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <div>
                  <span style={{ fontSize: "0.75rem", color: "#7a6e63", letterSpacing: "0.08em", textTransform: "uppercase" }}>Topic: </span>
                  <span style={{ fontWeight: 700, color: "#c8a97e", fontSize: "1rem" }}>{result.topic}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <Clock size={12} color="#7a6e63" />
                  <span style={{ fontSize: "0.75rem", color: "#7a6e63" }}>{new Date(result.created_at).toLocaleString()}</span>
                </div>
              </div>

              {result.summary && (
                <div style={{ background: "rgba(200,169,126,0.06)", border: "1px solid rgba(200,169,126,0.15)", borderRadius: 10, padding: "14px 16px", marginBottom: 20 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                    <Sparkles size={14} color="#c8a97e" />
                    <span style={{ fontSize: "0.75rem", color: "#c8a97e", fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase" }}>AI Summary</span>
                  </div>
                  <p style={{ fontSize: "0.875rem", color: "#e8ddd0", lineHeight: 1.6 }}>{result.summary}</p>
                </div>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {result.articles.map((a, i) => (
                  <div key={i} className="glass-sm" style={{ padding: "14px 16px" }}>
                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                      <div style={{ flex: 1 }}>
                        <a href={a.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: "0.875rem", fontWeight: 600, color: "#f0e8dc", textDecoration: "none", display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                          {a.title} <ExternalLink size={12} color="#7a6e63" />
                        </a>
                        {a.snippet && <p style={{ fontSize: "0.78rem", color: "#7a6e63", lineHeight: 1.5 }}>{a.snippet}</p>}
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 6 }}>
                          {a.source && <span style={{ fontSize: "0.7rem", color: "#a89b8c", background: "rgba(255,245,235,0.05)", padding: "2px 8px", borderRadius: 6 }}>{a.source}</span>}
                          {a.published_at && (
                            <span style={{ fontSize: "0.7rem", color: "#7a6e63", display: "flex", alignItems: "center", gap: 4 }}>
                              <Clock size={10} /> {new Date(a.published_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                            </span>
                          )}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                        <button className="btn-ghost" onClick={() => saveToDraft(a)} style={{ padding: "6px 12px", fontSize: "0.75rem", background: "rgba(200,169,126,0.1)", color: "#c8a97e" }}>
                          <Edit3 size={12} /> Save Draft
                        </button>
                        <Link href={`/content?topic=${encodeURIComponent(a.title)}&snippet=${encodeURIComponent(a.snippet||"")}&source=${encodeURIComponent(a.url)}`}>
                          <button className="btn-ghost" style={{ padding: "6px 12px", fontSize: "0.75rem" }}>
                            <Sparkles size={12} /> Generate
                          </button>
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {results.length === 0 && !loading && (
        <div style={{ textAlign: "center", padding: "80px 0", color: "#7a6e63" }}>
          <Radar size={48} style={{ margin: "0 auto 16px", opacity: 0.3 }} />
          <div style={{ fontWeight: 600, marginBottom: 8 }}>No results yet</div>
          <div style={{ fontSize: "0.875rem" }}>Search for a topic or activate Radar mode above</div>
        </div>
      )}
    </div>
  );
}
