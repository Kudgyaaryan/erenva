import { useState, useRef, useEffect } from "react";
import ProductListingCard from "./ProductListingCard";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";

export default function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: "assistant", text: "Hi! I'm Erevna AI. How can I help you find the right software today? (e.g. 'crm for startup under 10000')" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) scrollToBottom();
  }, [messages, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = input.trim();
    setMessages(prev => [...prev, { role: "user", text: userMsg }]);
    setInput("");
    setLoading(true);

    // Add placeholder assistant message
    setMessages(prev => [...prev, { role: "assistant", text: "🧠 AI is analyzing your search...", tools: [] }]);

    try {
      const history = messages
        .filter(m => m.text !== "🧠 AI is analyzing your search..." && !m.text.startsWith("Hi! I'm Erevna AI"))
        .map(m => ({ role: m.role, content: m.text }));

      const res = await fetch(`${API}/tools/chat/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: userMsg, history })
      });
      if (!res.ok) throw new Error("Search failed");

      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      let accumulatedText = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop(); // Keep the last incomplete line in the buffer

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const chunk = JSON.parse(line);
            if (chunk.type === "text") {
              accumulatedText += chunk.text;
              setMessages(prev => {
                const next = [...prev];
                const lastIdx = next.length - 1;
                if (lastIdx >= 0 && next[lastIdx].role === "assistant") {
                  next[lastIdx] = { ...next[lastIdx], text: accumulatedText };
                }
                return next;
              });
            }
          } catch (e) {
            console.error("Failed to parse chunk:", e);
          }
        }
      }
    } catch (err) {
      setMessages(prev => {
        const next = [...prev];
        const last = next[next.length - 1];
        if (last && last.role === "assistant") {
          last.text = "Oops! I ran into an issue connecting to the AI brain. Please make sure Ollama is running.";
        }
        return next;
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          position: "fixed",
          bottom: "2rem",
          right: "2rem",
          width: "3.5rem",
          height: "3.5rem",
          borderRadius: "50%",
          background: "#1e293b",
          color: "white",
          boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
          border: "none",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 9999,
          transition: "transform 0.2s"
        }}
        onMouseEnter={(e) => e.currentTarget.style.transform = "scale(1.05)"}
        onMouseLeave={(e) => e.currentTarget.style.transform = "scale(1)"}
      >
        {isOpen ? (
          <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
        ) : (
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        )}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div style={{
          position: "fixed",
          bottom: "6.5rem",
          right: "2rem",
          width: "400px",
          height: "600px",
          maxHeight: "80vh",
          background: "white",
          borderRadius: "1rem",
          boxShadow: "0 10px 40px rgba(0,0,0,0.15)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          zIndex: 9998,
          border: "1px solid #e5e7eb"
        }}>
          {/* Header */}
          <div style={{ background: "#1e293b", padding: "1rem 1.25rem", color: "white", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <div style={{ width: "8px", height: "8px", background: "#22c55e", borderRadius: "50%" }} />
              <div>
                <h4 style={{ margin: 0, fontSize: "1rem", fontWeight: 600 }}>Erevna AI Assistant</h4>
                <p style={{ margin: 0, fontSize: "0.75rem", color: "#94a3b8" }}>Powered by Llama 3.2</p>
              </div>
            </div>
            {/* Expand Button */}
            <a href="/chat" style={{ color: "#cbd5e1", textDecoration: "none", display: "flex", alignItems: "center", justifyContent: "center", padding: "0.25rem", borderRadius: "0.25rem", transition: "background 0.2s" }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.1)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"} title="Expand to full page">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
            </a>
          </div>

          {/* Messages Area */}
          <div style={{ flex: 1, padding: "1.25rem", overflowY: "auto", display: "flex", flexDirection: "column", gap: "1rem", background: "#f8fafc" }}>
            {messages.map((msg, i) => (
              <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: msg.role === "user" ? "flex-end" : "flex-start" }}>
                <div style={{
                  background: msg.role === "user" ? "#4285F4" : "white",
                  color: msg.role === "user" ? "white" : "#1e293b",
                  padding: "0.75rem 1rem",
                  borderRadius: "1rem",
                  borderBottomRightRadius: msg.role === "user" ? 0 : "1rem",
                  borderBottomLeftRadius: msg.role === "assistant" ? 0 : "1rem",
                  maxWidth: "85%",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.05)",
                  border: msg.role === "assistant" ? "1px solid #e5e7eb" : "none",
                  fontSize: "0.9rem",
                  lineHeight: 1.5
                }}>
                  {msg.text}
                </div>
              </div>
            ))}
            
            {loading && (
              <div style={{ alignSelf: "flex-start", background: "white", padding: "0.75rem 1rem", borderRadius: "1rem", borderBottomLeftRadius: 0, border: "1px solid #e5e7eb", color: "#64748b", fontSize: "0.9rem" }}>
                <span className="animate-pulse">Thinking...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <form onSubmit={handleSubmit} style={{ padding: "1rem", background: "white", borderTop: "1px solid #e5e7eb", display: "flex", gap: "0.5rem" }}>
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask anything..."
              disabled={loading}
              style={{
                flex: 1,
                padding: "0.75rem 1rem",
                borderRadius: "9999px",
                border: "1px solid #cbd5e1",
                fontSize: "0.9rem",
                outline: "none"
              }}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              style={{
                background: "#4285F4",
                color: "white",
                border: "none",
                borderRadius: "50%",
                width: "2.5rem",
                height: "2.5rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: loading || !input.trim() ? "not-allowed" : "pointer",
                opacity: loading || !input.trim() ? 0.6 : 1
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
            </button>
          </form>
        </div>
      )}
    </>
  );
}
