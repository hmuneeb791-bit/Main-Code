"use client";
import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { contentAPI } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { Sparkles, Image as ImageIcon, FileText, Send, Copy, Check, Download } from "lucide-react";
import toast from "react-hot-toast";

export default function ContentPage() {
  const params = useSearchParams();
  const {
    contentTopic: topic, contentSnippet: snippet, contentSource: source,
    contentPlatform: platform, contentImageUrl: imageUrl, contentCaption: caption, setStore
  } = useAppStore();

  const setTopic = (v: string | ((prev: string) => string)) => setStore({ contentTopic: typeof v === 'function' ? v(useAppStore.getState().contentTopic) : v });
  const setSnippet = (v: string | ((prev: string) => string)) => setStore({ contentSnippet: typeof v === 'function' ? v(useAppStore.getState().contentSnippet) : v });
  const setSource = (v: string | ((prev: string) => string)) => setStore({ contentSource: typeof v === 'function' ? v(useAppStore.getState().contentSource) : v });
  const setPlatform = (v: string | ((prev: string) => string)) => setStore({ contentPlatform: typeof v === 'function' ? v(useAppStore.getState().contentPlatform) : v });
  const setImageUrl = (v: string | ((prev: string) => string)) => setStore({ contentImageUrl: typeof v === 'function' ? v(useAppStore.getState().contentImageUrl) : v });
  const setCaption = (v: string | ((prev: string) => string)) => setStore({ contentCaption: typeof v === 'function' ? v(useAppStore.getState().contentCaption) : v });

  // Fallback to URL params ONLY if the topic in store is completely empty
  useEffect(() => {
    if (params.get("topic") && !useAppStore.getState().contentTopic) setTopic(params.get("topic") || "");
    if (params.get("snippet") && !useAppStore.getState().contentSnippet) setSnippet(params.get("snippet") || "");
    if (params.get("source") && !useAppStore.getState().contentSource) setSource(params.get("source") || "");
  }, [params]);
  const [loadingImg, setLoadingImg]   = useState(false);
  const [loadingCap, setLoadingCap]   = useState(false);
  const [loadingFull, setLoadingFull] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [copied, setCopied]           = useState(false);

  const downloadImage = async (url: string) => {
    try {
      // For local /uploads/... URLs use full origin
      const fullUrl = url.startsWith("http") ? url : `http://localhost:8000${url}`;
      const response = await fetch(fullUrl);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `generated-image-${Date.now()}.png`;
      link.click();
      URL.revokeObjectURL(blobUrl);
      toast.success("Image downloaded!");
    } catch {
      window.open(url.startsWith("http") ? url : `http://localhost:8000${url}`, "_blank");
      toast("Opened image in new tab", { icon: "🖼️" });
    }
  };

  const genImage = async () => {
    if (!topic) { toast.error("Enter a topic"); return; }
    setLoadingImg(true);
    try {
      const r = await contentAPI.generateImage(`Stunning social media visual representing: ${topic}`);
      setImageUrl(r.data.image_url);
      toast.success("Image generated!");
    } catch (e: any) { toast.error(e.response?.data?.detail || "Image generation failed"); }
    finally { setLoadingImg(false); }
  };

  const genCaption = async () => {
    if (!topic) { toast.error("Enter a topic"); return; }
    setLoadingCap(true);
    try {
      const r = await contentAPI.generateCaption(topic, snippet, platform);
      setCaption(r.data.caption);
      toast.success("Caption generated!");
    } catch (e: any) { toast.error(e.response?.data?.detail || "Caption failed"); }
    finally { setLoadingCap(false); }
  };

  const fullPost = async () => {
    if (!topic) { toast.error("Enter a topic"); return; }
    setLoadingFull(true);
    try {
      const r = await contentAPI.fullPost({ topic, article_snippet: snippet, source_url: source, platform });
      setImageUrl(r.data.image_url);
      setCaption(r.data.caption);
      toast.success("Full post created and saved to Drafts!");
    } catch (e: any) { toast.error(e.response?.data?.detail || "Full post failed"); }
    finally { setLoadingFull(false); }
  };
  
  const toDraft = async () => {
    if (!imageUrl || !caption) { toast.error("Generate image and caption first"); return; }
    setSavingDraft(true);
    try {
      await contentAPI.toDraft(imageUrl, caption, platform, source);
      toast.success("Saved to Drafts!");
    } catch { toast.error("Failed to save draft"); }
    finally { setSavingDraft(false); }
  };

  const copyCaption = () => { navigator.clipboard.writeText(caption); setCopied(true); setTimeout(() => setCopied(false), 2000); };

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: "0.75rem", color: "#7a6e63", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 6 }}>Module 2</div>
        <h1 className="section-title">AI Content Factory</h1>
        <p className="section-subtitle">Generate images, captions, and full posts from any topic</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        {/* Input panel */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="glass" style={{ padding: "28px" }}>
            <h2 style={{ fontWeight: 600, color: "#f0e8dc", marginBottom: 20, fontSize: "0.95rem" }}>Content Inputs</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ fontSize: "0.78rem", color: "#a89b8c", display: "block", marginBottom: 6 }}>Topic / Headline *</label>
                <input className="input-clay" placeholder="e.g. OpenAI releases GPT-5..." value={topic} onChange={e => setTopic(e.target.value)} />
              </div>
              <div>
                <label style={{ fontSize: "0.78rem", color: "#a89b8c", display: "block", marginBottom: 6 }}>News Snippet (optional)</label>
                <textarea className="input-clay" placeholder="Paste article excerpt for context..." value={snippet} onChange={e => setSnippet(e.target.value)}
                  style={{ resize: "vertical", minHeight: 80 }} />
              </div>
              <div>
                <label style={{ fontSize: "0.78rem", color: "#a89b8c", display: "block", marginBottom: 6 }}>Source URL (optional)</label>
                <input className="input-clay" placeholder="https://..." value={source} onChange={e => setSource(e.target.value)} />
              </div>
              <div>
                <label style={{ fontSize: "0.78rem", color: "#a89b8c", display: "block", marginBottom: 6 }}>Platform</label>
                <select className="input-clay" value={platform} onChange={e => setPlatform(e.target.value)} style={{ background: "rgba(255,245,235,0.04)", color: "#f0e8dc" }}>
                  {["instagram","twitter","linkedin","facebook","tiktok"].map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase()+p.slice(1)}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="glass" style={{ padding: "24px" }}>
            <h2 style={{ fontWeight: 600, color: "#f0e8dc", marginBottom: 16, fontSize: "0.95rem" }}>Generate</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <button className="btn-ghost" onClick={genImage} disabled={loadingImg} style={{ justifyContent: "flex-start", padding: "14px 16px", width: "100%" }}>
                <ImageIcon size={16} color="#c8a97e" />
                <div style={{ textAlign: "left" }}>
                  <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#f0e8dc" }}>{loadingImg ? "Generating Image..." : "Generate Image"}</div>
                  <div style={{ fontSize: "0.72rem", color: "#7a6e63" }}>DALL-E 3 HD visual</div>
                </div>
              </button>
              <button className="btn-ghost" onClick={genCaption} disabled={loadingCap} style={{ justifyContent: "flex-start", padding: "14px 16px", width: "100%" }}>
                <FileText size={16} color="#7a9b8a" />
                <div style={{ textAlign: "left" }}>
                  <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#f0e8dc" }}>{loadingCap ? "Generating Caption..." : "Generate Caption"}</div>
                  <div style={{ fontSize: "0.72rem", color: "#7a6e63" }}>5+ lines with 8+ hashtags</div>
                </div>
              </button>
              <button className="btn-primary" onClick={fullPost} disabled={loadingFull} style={{ justifyContent: "center", padding: "14px 16px", width: "100%" }}>
                <Send size={16} />
                {loadingFull ? "Creating Full Post..." : "Full Post → Drafts"}
              </button>
            </div>
          </div>
        </div>

        {/* Output panel */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {imageUrl ? (
            <div className="glass" style={{ padding: "20px" }}>
              <div style={{ fontWeight: 600, color: "#f0e8dc", fontSize: "0.9rem", marginBottom: 12 }}>Generated Image</div>
              <img src={imageUrl} alt="Generated" style={{ width: "100%", borderRadius: 10, objectFit: "cover", maxHeight: 300 }} />
              <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
                <a href={imageUrl.startsWith("http") ? imageUrl : `http://localhost:8000${imageUrl}`} target="_blank" rel="noopener noreferrer" className="btn-ghost" style={{ flex: 1, justifyContent: "center", fontSize: "0.8rem", padding: "8px 12px" }}>
                  Open Full Size
                </a>
                <button
                  className="btn-ghost"
                  onClick={() => downloadImage(imageUrl)}
                  title="Download image"
                  style={{ padding: "8px 14px", display: "flex", alignItems: "center", gap: 6, fontSize: "0.8rem" }}
                >
                  <Download size={14} /> Download
                </button>
              </div>
            </div>
          ) : (
            <div className="glass" style={{ padding: "40px 20px", textAlign: "center" }}>
              <ImageIcon size={48} style={{ margin: "0 auto 12px", color: "#3d3830" }} />
              <div style={{ color: "#7a6e63", fontSize: "0.85rem" }}>Generated image will appear here</div>
            </div>
          )}

          {caption ? (
            <div className="glass" style={{ padding: "20px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                <div style={{ fontWeight: 600, color: "#f0e8dc", fontSize: "0.9rem" }}>Generated Caption</div>
                <button className="btn-ghost" onClick={copyCaption} style={{ padding: "6px 12px", fontSize: "0.75rem" }}>
                  {copied ? <><Check size={12} color="#6aab7a" /> Copied!</> : <><Copy size={12} /> Copy</>}
                </button>
              </div>
              <div style={{ fontSize: "0.85rem", color: "#e8ddd0", lineHeight: 1.7, whiteSpace: "pre-wrap", background: "rgba(255,245,235,0.03)", padding: "14px", borderRadius: 10, border: "1px solid rgba(255,245,235,0.06)" }}>
                {caption}
              </div>
              <button
                className="btn-primary"
                onClick={toDraft}
                disabled={savingDraft || !imageUrl}
                style={{ width: "100%", justifyContent: "center", marginTop: 12, fontSize: "0.85rem" }}
              >
                <Send size={15} />
                {savingDraft ? "Saving..." : "Save Combined to Drafts"}
              </button>
            </div>
          ) : (
            <div className="glass" style={{ padding: "40px 20px", textAlign: "center" }}>
              <Sparkles size={48} style={{ margin: "0 auto 12px", color: "#3d3830" }} />
              <div style={{ color: "#7a6e63", fontSize: "0.85rem" }}>Generated caption will appear here</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
