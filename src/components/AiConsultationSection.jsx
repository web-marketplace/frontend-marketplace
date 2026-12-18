import { useEffect, useRef, useState } from "react";
import { api, DEFAULT_SELLER_ID } from "../api/client";

const formatRupiah = (num) => "Rp" + Number(num || 0).toLocaleString("id-ID");

const INITIAL_SUGGESTIONS = [
  "Lihat ringkasan produk toko saya",
  "Buatkan ide promo untuk Kopi Susu Gula Aren",
  "Produk apa yang cocok untuk Flash Sale?",
  "Bandingkan harga dengan kompetitor",
];

export default function AiConsultationSection({ isOpen = false, onClose, refreshKey = 0 }) {
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "assistant",
      text: "Halo! Saya Asisten AI toco market. Tanyakan ide promo, stok & katalog tokomu, atau minta perbandingan kompetitor jika diperlukan.",
      cards: [],
      suggestions: INITIAL_SUGGESTIONS,
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [messages, loading, isOpen]);

  useEffect(() => {
    // Keep refreshKey dependency reactive if needed later
  }, [refreshKey]);

  if (!isOpen) return null;

  const sendMessage = async (text) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: "user",
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setLoading(true);
    setErrorMsg("");

    try {
      const data = await api.consultAi({
        sellerId: DEFAULT_SELLER_ID,
        message: trimmed,
      });

      const assistantMsg = {
        id: `ai-${Date.now()}`,
        role: "assistant",
        provider: data.provider,
        text: data.result?.answer || "Berikut hasil analisis dari AI toco market.",
        cards: Array.isArray(data.result?.cards) ? data.result.cards : [],
        suggestions:
          Array.isArray(data.result?.followUpSuggestions) && data.result.followUpSuggestions.length > 0
            ? data.result.followUpSuggestions
            : INITIAL_SUGGESTIONS,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setErrorMsg(err?.message || "Gagal menghubungi AI Backend.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(inputText);
  };

  const lastAssistantWithSuggestions = [...messages]
    .reverse()
    .find((m) => m.role === "assistant" && m.suggestions?.length > 0);
  const activeSuggestions = lastAssistantWithSuggestions?.suggestions || INITIAL_SUGGESTIONS;

  return (
    <aside
      id="ai-consultation-section"
      className="toco-ai-popover"
      aria-label="Chat AI Seller"
    >
      <div className="toco-ai-popover-header">
        <div className="toco-ai-popover-title">
          <span className="ai-logo-mark" aria-hidden="true">
            AI
          </span>
          <div>
            <strong>Asisten AI Seller</strong>
            <small>Siap bantu katalog & promo</small>
          </div>
        </div>
        <button
          type="button"
          className="toco-ai-popover-close"
          aria-label="Tutup chat AI"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      <div className="toco-chatbox toco-chatbox-compact">
        <div className="toco-chat-messages toco-chat-messages-compact">
          {messages.map((msg) => (
            <div key={msg.id} className={`toco-chat-row ${msg.role}`}>
              <div className={`toco-chat-bubble ${msg.role}`}>
                {msg.provider && (
                  <div className="toco-chat-meta">
                    <span className="toco-ai-badge">AI • {msg.provider}</span>
                  </div>
                )}
                <p className="toco-chat-text">{msg.text}</p>

                {msg.cards && msg.cards.length > 0 && (
                  <div className="toco-comp-grid toco-comp-grid-compact">
                    {msg.cards.map((card) => {
                      const diff = card.priceDiff;
                      const diffLabel =
                        diff === undefined
                          ? null
                          : diff < 0
                            ? `${formatRupiah(Math.abs(diff))} lebih murah`
                            : diff > 0
                              ? `${formatRupiah(diff)} lebih mahal`
                              : "Harga sama";
                      const diffClass =
                        diff === undefined ? "" : diff < 0 ? "cheaper" : diff > 0 ? "pricier" : "same";

                      return (
                        <article key={card.id} className="toco-comp-card">
                          <div className="toco-comp-head">
                            <span className="toco-comp-store">🏪 {card.storeName}</span>
                            <span className="toco-comp-cat">{card.category}</span>
                          </div>
                          <h4 className="toco-comp-title">{card.title}</h4>
                          <div className="toco-comp-price-row">
                            <strong>{formatRupiah(card.price)}</strong>
                            <span>Stok: {card.stock}</span>
                          </div>
                          {diffLabel && (
                            <div className={`toco-comp-diff ${diffClass}`}>
                              vs {card.compareToTitle}: <strong>{diffLabel}</strong>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="toco-chat-row assistant">
              <div className="toco-chat-bubble assistant">
                <p className="toco-chat-text">Menyiapkan jawaban...</p>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <div className="toco-chat-suggestions">
          <small>Saran:</small>
          <div className="toco-suggestion-list">
            {activeSuggestions.map((sugg) => (
              <button
                key={sugg}
                type="button"
                className="toco-suggestion-btn"
                disabled={loading}
                onClick={() => sendMessage(sugg)}
              >
                {sugg}
              </button>
            ))}
          </div>
        </div>

        {errorMsg && (
          <div className="studio-alert error" style={{ margin: "0 10px 8px" }}>
            {errorMsg}
          </div>
        )}

        <form className="toco-chat-input-row" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Tanya AI seller..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={loading}
          />
          <button type="submit" className="toco-btn-yellow" disabled={loading || !inputText.trim()}>
            {loading ? "..." : "Kirim"}
          </button>
        </form>
      </div>
    </aside>
  );
}
