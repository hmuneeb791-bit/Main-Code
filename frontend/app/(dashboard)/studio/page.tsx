"use client";
import { useState, useCallback } from "react";
import { studioAPI } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { useDropzone } from "react-dropzone";
import { Palette, Wand2, Upload, Send, Image as ImageIcon, X } from "lucide-react";
import toast from "react-hot-toast";

interface Message { role: "user" | "assistant"; content: string; imageUrl?: string; }

export default function StudioPage() {
  const { 
    studioMessages: messages, studioInput: input, studioStyle: style, 
    studioLogoUrls: logoUrls, studioLastImage: lastImageUrl, setStore 
  } = useAppStore();

  const setMessages = (v: Message[] | ((prev: Message[]) => Message[])) => setStore({ studioMessages: typeof v === 'function' ? v(useAppStore.getState().studioMessages) : v });
  const setInput = (v: string | ((prev: string) => string)) => setStore({ studioInput: typeof v === 'function' ? v(useAppStore.getState().studioInput) : v });
  const setStyle = (v: string | ((prev: string) => string)) => setStore({ studioStyle: typeof v === 'function' ? v(useAppStore.getState().studioStyle) : v });
  const setLogoUrls = (v: string[] | ((prev: string[]) => string[])) => setStore({ studioLogoUrls: typeof v === 'function' ? v(useAppStore.getState().studioLogoUrls) : v });
  const setLastImageUrl = (v: string | ((prev: string) => string)) => setStore({ studioLastImage: typeof v === 'function' ? v(useAppStore.getState().studioLastImage) : v });

  const [loading, setLoading]       = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const onLogoDrop = useCallback(async (files: File[]) => {
    if (logoUrls.length + files.length > 5) { toast.error("Max 5 logos"); return; }
    setUploadingLogo(true);
    try {
      const r = await studioAPI.uploadLogos(files);
      const uploaded = r.data.logo_urls.map((u: string) => `http://localhost:8000${u}`);
      setLogoUrls(prev => [...prev, ...uploaded].slice(0, 5));
      toast.success(`${files.length} logo(s) uploaded`);
    } catch { toast.error("Logo upload failed"); }
    finally { setUploadingLogo(false); }
  }, [logoUrls]);

  const { getRootProps, getInputProps } = useDropzone({ onDrop: onLogoDrop, accept: { "image/*": [] }, multiple: true });

  const generate = async () => {
    if (!input.trim()) return;
    const userMsg: Message = { role: "user", content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    try {
      const r = await studioAPI.generate(input, logoUrls, style);
      const assistantMsg: Message = {
        role: "assistant",
        content: `Here's your generated design! Prompt used: "${r.data.dalle_prompt}"`,
        imageUrl: r.data.image_url,
      };
      setMessages(prev => [...prev, assistantMsg]);
      setLastImageUrl(r.data.image_url);
    } catch (e: any) {
      setMessages(prev => [...prev, { role: "assistant", content: `Error: ${e.response?.data?.detail || "Generation failed"}` }]);
    } finally { setLoading(false); }
  };

  const toDraft = async () => {
    if (!lastImageUrl) { toast.error("Generate an image first"); return; }
    try {
      await studioAPI.toDraft(lastImageUrl, undefined, "instagram");
      toast.success("Saved to Drafts!");
    } catch { toast.error("Failed to save"); }
  };

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: "0.75rem", color: "#7a6e63", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 6 }}>Module 4</div>
        <h1 className="section-title">Agentic Design Studio</h1>
        <p className="section-subtitle">Chat with your AI creative agent to generate stunning posts</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: 24 }}>
        {/* Sidebar controls */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="glass" style={{ padding: "24px" }}>
            <h3 style={{ fontWeight: 600, color: "#f0e8dc", fontSize: "0.9rem", marginBottom: 16 }}>Style</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {["modern","minimalist","bold","retro","luxury","cinematic"].map(s => (
                <button key={s} onClick={() => setStyle(s)} style={{
                  padding: "8px 12px", borderRadius: 8, border: "1px solid",
                  borderColor: style === s ? "rgba(200,169,126,0.4)" : "rgba(255,245,235,0.08)",
                  background: style === s ? "rgba(200,169,126,0.12)" : "transparent",
                  color: style === s ? "#c8a97e" : "#7a6e63",
                  cursor: "pointer", fontSize: "0.82rem", fontWeight: style === s ? 600 : 400,
                  textAlign: "left", transition: "all 0.2s",
                }}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Logo upload */}
          <div className="glass" style={{ padding: "24px" }}>
            <h3 style={{ fontWeight: 600, color: "#f0e8dc", fontSize: "0.9rem", marginBottom: 4 }}>Brand Logos</h3>
            <div style={{ fontSize: "0.75rem", color: "#7a6e63", marginBottom: 14 }}>{logoUrls.length}/5 uploaded</div>
            <div {...getRootProps()} style={{
              border: "2px dashed rgba(255,245,235,0.1)", borderRadius: 10,
              padding: "20px", textAlign: "center", cursor: "pointer",
              background: "rgba(255,245,235,0.02)", transition: "all 0.25s", marginBottom: 12,
            }}
            onMouseEnter={e => (e.currentTarget.style.borderColor = "rgba(200,169,126,0.3)")}
            onMouseLeave={e => (e.currentTarget.style.borderColor = "rgba(255,245,235,0.1)")}>
              <input {...getInputProps()} />
              <Upload size={20} style={{ margin: "0 auto 6px", color: uploadingLogo ? "#c8a97e" : "#5a5248" }} />
              <div style={{ fontSize: "0.75rem", color: "#7a6e63" }}>{uploadingLogo ? "Uploading..." : "Drop logos here"}</div>
            </div>
            {logoUrls.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {logoUrls.map((u, i) => (
                  <div key={i} style={{ position: "relative", width: 48, height: 48 }}>
                    <img src={u} alt="" style={{ width: "100%", height: "100%", objectFit: "contain", borderRadius: 6, border: "1px solid rgba(255,245,235,0.1)", background: "rgba(255,255,255,0.05)" }} />
                    <button onClick={() => setLogoUrls(prev => prev.filter((_, idx) => idx !== i))} style={{ position: "absolute", top: -4, right: -4, background: "#c46a5a", border: "none", borderRadius: "50%", width: 16, height: 16, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                      <X size={8} color="white" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {lastImageUrl && (
            <button className="btn-primary" onClick={toDraft} style={{ width: "100%", justifyContent: "center" }}>
              <Send size={16} /> Save to Drafts
            </button>
          )}
        </div>

        {/* Chat area */}
        <div className="glass" style={{ padding: "0", display: "flex", flexDirection: "column", height: "70vh" }}>
          <div style={{ flex: 1, overflowY: "auto", padding: "24px", display: "flex", flexDirection: "column", gap: 16 }}>
            {messages.map((msg, i) => (
              <div key={i} style={{ display: "flex", justifyContent: msg.role === "user" ? "flex-end" : "flex-start" }}>
                {msg.role === "assistant" && (
                  <div style={{ width: 32, height: 32, borderRadius: 10, background: "linear-gradient(135deg, #c8a97e, #8b6b4a)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginRight: 10, alignSelf: "flex-end" }}>
                    <Palette size={14} color="#1a1714" />
                  </div>
                )}
                <div style={{ maxWidth: "75%" }}>
                  <div style={{
                    padding: "12px 16px", borderRadius: 12,
                    background: msg.role === "user" ? "linear-gradient(135deg, rgba(200,169,126,0.2), rgba(200,169,126,0.1))" : "rgba(255,245,235,0.05)",
                    border: `1px solid ${msg.role === "user" ? "rgba(200,169,126,0.3)" : "rgba(255,245,235,0.08)"}`,
                    color: "#f0e8dc", fontSize: "0.875rem", lineHeight: 1.6,
                  }}>
                    {msg.content}
                  </div>
                  {msg.imageUrl && (
                    <img src={msg.imageUrl} alt="Generated" style={{ width: "100%", borderRadius: 10, marginTop: 8, objectFit: "cover", maxHeight: 300, border: "1px solid rgba(255,245,235,0.08)" }} />
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 10, background: "linear-gradient(135deg, #c8a97e, #8b6b4a)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Palette size={14} color="#1a1714" />
                </div>
                <div style={{ padding: "12px 16px", borderRadius: 12, background: "rgba(255,245,235,0.05)", border: "1px solid rgba(255,245,235,0.08)", display: "flex", gap: 4 }}>
                  {[0,1,2].map(i => <div key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: "#c8a97e", animation: `pulse 1s ${i*0.2}s infinite` }} />)}
                </div>
              </div>
            )}
          </div>

          {/* Input bar */}
          <div style={{ padding: "16px 24px", borderTop: "1px solid rgba(255,245,235,0.06)", display: "flex", gap: 10 }}>
            <input className="input-clay" placeholder={`Describe your ${style} post... (logos will be integrated)`}
              value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && !e.shiftKey && !loading && generate()}
              style={{ flex: 1 }} />
            <button className="btn-primary" onClick={generate} disabled={loading || !input.trim()} style={{ padding: "10px 20px", whiteSpace: "nowrap" }}>
              <Wand2 size={16} /> Generate
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
