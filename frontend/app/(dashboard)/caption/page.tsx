"use client";
import { useState, useCallback } from "react";
import { captionAPI } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { useDropzone } from "react-dropzone";
import { Upload, Image as ImageIcon, Sparkles, Send, Link as LinkIcon, Plus, X, Download, CheckCheck } from "lucide-react";
import toast from "react-hot-toast";

interface CaptionResult { url: string; caption: string; platform: string; }

export default function CaptionPage() {
  const {
    captionMediaUrls: mediaUrls, captionUrlInput: urlInput,
    captionPlatform: platform, captionResults: results, setStore
  } = useAppStore();

  const setMediaUrls = (v: string[] | ((prev: string[]) => string[])) => setStore({ captionMediaUrls: typeof v === 'function' ? v(useAppStore.getState().captionMediaUrls) : v });
  const setUrlInput = (v: string | ((prev: string) => string)) => setStore({ captionUrlInput: typeof v === 'function' ? v(useAppStore.getState().captionUrlInput) : v });
  const setPlatform = (v: string[] | ((prev: string[]) => string[])) => setStore({ captionPlatform: typeof v === 'function' ? v(useAppStore.getState().captionPlatform) : v });
  const setResults = (v: any[] | ((prev: any[]) => any[])) => setStore({ captionResults: typeof v === 'function' ? v(useAppStore.getState().captionResults) : v });

  const [loading, setLoading]         = useState(false);
  const [uploading, setUploading]     = useState(false);
  const [savingAll, setSavingAll]     = useState(false);

  const onDrop = useCallback(async (accepted: File[]) => {
    if (mediaUrls.length + accepted.length > 10) { toast.error("Max 10 items"); return; }
    setUploading(true);
    try {
      const r = await captionAPI.upload(accepted);
      const uploaded = r.data.urls.map((u: string) => `http://localhost:8000${u}`);
      setMediaUrls(prev => [...prev, ...uploaded].slice(0, 10));
      toast.success(`${accepted.length} file(s) uploaded`);
    } catch { toast.error("Upload failed"); }
    finally { setUploading(false); }
  }, [mediaUrls]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, multiple: true, accept: { "image/*": [], "video/*": [] } });
  const addUrl = () => { if (!urlInput.trim()) return; if (mediaUrls.length >= 10) { toast.error("Max 10 items"); return; } setMediaUrls(prev => [...prev, urlInput.trim()]); setUrlInput(""); };
  const removeUrl = (i: number) => setMediaUrls(prev => prev.filter((_, idx) => idx !== i));

  const analyze = async () => {
    if (mediaUrls.length === 0) { toast.error("Add at least one media item"); return; }
    if (platform.length === 0) { toast.error("Select at least one platform"); return; }
    setLoading(true);
    try {
      const platformString = platform.join(",");
      const r = await captionAPI.analyze(mediaUrls, platformString);
      setResults(r.data.captions);
      toast.success(`${r.data.captions.length} captions generated!`);
    } catch (e: any) { toast.error(e.response?.data?.detail || "Analysis failed"); }
    finally { setLoading(false); }
  };

  const toDraft = async (url: string, cap: string, plat: string) => {
    try {
      await captionAPI.toDraft(url, cap, plat);
      toast.success("Saved to Drafts!");
    } catch { toast.error("Failed to save draft"); }
  };

  const saveAllToDrafts = async () => {
    if (results.length === 0) { toast.error("No captions to save"); return; }
    setSavingAll(true);
    try {
      await Promise.all(results.map((r: CaptionResult) => captionAPI.toDraft(r.url, r.caption, r.platform)));
      toast.success(`✅ All ${results.length} captions saved to Drafts!`);
    } catch { toast.error("Some drafts failed to save"); }
    finally { setSavingAll(false); }
  };

  const downloadImage = async (url: string, platform: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `caption-${platform}-${Date.now()}.jpg`;
      link.click();
      URL.revokeObjectURL(blobUrl);
      toast.success("Image downloaded!");
    } catch {
      // Fallback for cross-origin images — open in new tab
      window.open(url, "_blank");
      toast("Opened image in new tab", { icon: "🖼️" });
    }
  };

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: "0.75rem", color: "#7a6e63", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 6 }}>Module 3</div>
        <h1 className="section-title">Caption Master</h1>
        <p className="section-subtitle">AI Vision analyzes your media and generates platform-optimized captions</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Upload zone */}
          <div className="glass" style={{ padding: "24px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <h2 style={{ fontWeight: 600, color: "#f0e8dc", fontSize: "0.95rem" }}>Upload Media</h2>
              <span style={{ fontSize: "0.72rem", color: "#7a6e63" }}>{mediaUrls.length}/10 items</span>
            </div>
            <div {...getRootProps()} style={{
              border: `2px dashed ${isDragActive ? "#c8a97e" : "rgba(255,245,235,0.1)"}`,
              borderRadius: 12, padding: "32px 20px", textAlign: "center", cursor: "pointer",
              background: isDragActive ? "rgba(200,169,126,0.05)" : "rgba(255,245,235,0.02)",
              transition: "all 0.25s", marginBottom: 14,
            }}>
              <input {...getInputProps()} />
              {uploading ? (
                <div style={{ color: "#c8a97e" }}><div className="animate-spin" style={{ width: 24, height: 24, border: "2px solid #c8a97e", borderTopColor: "transparent", borderRadius: "50%", margin: "0 auto 8px" }} />Uploading...</div>
              ) : (
                <>
                  <Upload size={32} style={{ margin: "0 auto 10px", color: isDragActive ? "#c8a97e" : "#3d3830" }} />
                  <div style={{ fontSize: "0.85rem", color: isDragActive ? "#c8a97e" : "#7a6e63" }}>
                    {isDragActive ? "Drop files here!" : "Drag & drop images/videos or click to browse"}
                  </div>
                  <div style={{ fontSize: "0.72rem", color: "#5a5248", marginTop: 4 }}>Up to 10 items • Images & Videos</div>
                </>
              )}
            </div>

            {/* URL input */}
            <div style={{ display: "flex", gap: 8 }}>
              <div style={{ position: "relative", flex: 1 }}>
                <LinkIcon size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#7a6e63" }} />
                <input className="input-clay" placeholder="Or paste Cloudinary/image URL..." value={urlInput} onChange={e => setUrlInput(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && addUrl()} style={{ paddingLeft: 30 }} />
              </div>
              <button className="btn-ghost" onClick={addUrl} style={{ padding: "8px 14px" }}><Plus size={16} /></button>
            </div>
          </div>

          {/* Media thumbnails */}
          {mediaUrls.length > 0 && (
            <div className="glass" style={{ padding: "20px" }}>
              <h3 style={{ fontWeight: 600, color: "#f0e8dc", fontSize: "0.85rem", marginBottom: 12 }}>Selected Media</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(80px, 1fr))", gap: 8 }}>
                {mediaUrls.map((url, i) => (
                  <div key={i} style={{ position: "relative", aspectRatio: "1", borderRadius: 8, overflow: "hidden", border: "1px solid rgba(255,245,235,0.08)" }}>
                    <img src={url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                    <button onClick={() => removeUrl(i)} style={{ position: "absolute", top: 3, right: 3, background: "rgba(0,0,0,0.7)", border: "none", borderRadius: "50%", width: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                      <X size={10} color="white" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Platform selector + Analyze */}
          <div className="glass" style={{ padding: "20px" }}>
            <label style={{ fontSize: "0.78rem", color: "#a89b8c", display: "block", marginBottom: 12 }}>Select Platforms (Multi-select)</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
              {["instagram", "twitter", "linkedin", "facebook", "tiktok"].map(p => {
                const isActive = platform.includes(p);
                return (
                  <button
                    key={p}
                    onClick={() => {
                      if (isActive) setPlatform(prev => prev.filter(x => x !== p));
                      else setPlatform(prev => [...prev, p]);
                    }}
                    style={{
                      padding: "6px 14px", borderRadius: 20, fontSize: "0.75rem", fontWeight: 500,
                      transition: "all 0.2s", border: "1px solid",
                      background: isActive ? "rgba(200,169,126,0.2)" : "rgba(255,245,235,0.02)",
                      borderColor: isActive ? "#c8a97e" : "rgba(255,245,235,0.1)",
                      color: isActive ? "#f0e8dc" : "#7a6e63", cursor: "pointer", textTransform: "capitalize"
                    }}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
            <button className="btn-primary" onClick={analyze} disabled={loading || mediaUrls.length === 0 || platform.length === 0} style={{ width: "100%", justifyContent: "center" }}>
              <Sparkles size={16} />
              {loading ? "Analyzing with AI Vision..." : `Analyze ${mediaUrls.length} Item(s)`}
            </button>
          </div>
        </div>

        {/* Results */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {results.length > 0 && (
            /* Save All banner */
            <div className="glass" style={{ padding: "14px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "rgba(106,171,122,0.06)", border: "1px solid rgba(106,171,122,0.2)" }}>
              <div>
                <div style={{ fontWeight: 600, color: "#6aab7a", fontSize: "0.88rem" }}>
                  {results.length} caption{results.length > 1 ? "s" : ""} ready
                </div>
                <div style={{ fontSize: "0.72rem", color: "#7a6e63", marginTop: 2 }}>
                  Save all at once or individually below
                </div>
              </div>
              <button
                className="btn-primary"
                onClick={saveAllToDrafts}
                disabled={savingAll}
                style={{ background: "linear-gradient(135deg, #6aab7a 0%, #4a8a5a 100%)", whiteSpace: "nowrap", padding: "8px 16px", fontSize: "0.8rem" }}
              >
                <CheckCheck size={15} />
                {savingAll ? "Saving..." : `Save All (${results.length})`}
              </button>
            </div>
          )}

          {results.length > 0 ? results.map((r: CaptionResult, i: number) => (
            <div key={i} className="glass" style={{ padding: "20px" }}>
              <div style={{ display: "flex", gap: 12, marginBottom: 12 }}>
                <div style={{ position: "relative", flexShrink: 0 }}>
                  <img src={r.url} alt="" style={{ width: 64, height: 64, borderRadius: 8, objectFit: "cover", border: "1px solid rgba(255,245,235,0.08)" }} onError={e => { (e.target as HTMLImageElement).style.opacity = "0.3"; }} />
                  <button
                    onClick={() => downloadImage(r.url, r.platform)}
                    title="Download image"
                    style={{ position: "absolute", bottom: -4, right: -4, background: "rgba(200,169,126,0.9)", border: "none", borderRadius: "50%", width: 20, height: 20, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                  >
                    <Download size={10} color="#1a1714" />
                  </button>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
                    <div style={{ fontWeight: 600, color: "#f0e8dc", fontSize: "0.85rem" }}>Item {Math.floor(i / platform.length) + 1}</div>
                    <span style={{
                      fontSize: "0.65rem", padding: "2px 8px", borderRadius: 4,
                      background: "rgba(200,169,126,0.15)", color: "#c8a97e",
                      textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 700
                    }}>{r.platform}</span>
                  </div>
                  <div style={{ fontSize: "0.72rem", color: "#7a6e63", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.url}</div>
                </div>
              </div>
              <div style={{ fontSize: "0.82rem", color: "#e8ddd0", lineHeight: 1.6, whiteSpace: "pre-wrap", background: "rgba(255,245,235,0.03)", padding: "12px", borderRadius: 8, border: "1px solid rgba(255,245,235,0.06)", marginBottom: 12 }}>
                {r.caption}
              </div>
              <button className="btn-primary" onClick={() => toDraft(r.url, r.caption, r.platform)} style={{ width: "100%", justifyContent: "center", fontSize: "0.8rem", padding: "9px" }}>
                <Send size={14} /> Save to Drafts
              </button>
            </div>
          )) : (
            <div style={{ textAlign: "center", padding: "80px 0", color: "#7a6e63" }}>
              <ImageIcon size={48} style={{ margin: "0 auto 16px", color: "#3d3830" }} />
              <div style={{ fontWeight: 600, marginBottom: 8 }}>No captions yet</div>
              <div style={{ fontSize: "0.85rem" }}>Upload media and click Analyze</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
