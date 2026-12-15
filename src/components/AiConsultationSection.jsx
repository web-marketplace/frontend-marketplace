import { useEffect, useRef, useState } from "react";
import { api, DEFAULT_SELLER_ID } from "../api/client";

const formatRupiah = (num) => "Rp" + Number(num || 0).toLocaleString("id-ID");

const INITIAL_SUGGESTIONS = [
  "Siapa saja seller lain yang jual Kopi Susu Gula Aren?",
  "Bandingkan harga Butter Croissant dengan kompetitor",
  "Analisis persaingan Paket WFC di marketplace",
  "Lihat ringkasan semua katalog kompetitor",
];

export default function AiConsultationSection({ refreshKey = 0 }) {
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "assistant",
      text: "Halo! Saya Konsultan AI tocoffee. Saya sudah membaca seluruh katalog toko kamu dan semua seller kompetitor di marketplace. Pilih saran pertanyaan di bawah atau ketik pertanyaanmu seputar perbandingan harga, siapa saja yang jual produk serupa, maupun strategi bersaing!",
      cards: [],
      suggestions: INITIAL_SUGGESTIONS,
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [recentLogs, setRecentLogs] = useState([]);
  const [deletingLogId, setDeletingLogId] = useState(null);
  const chatEndRef = useRef(null);

  const loadContext = async () => {
    try {
      const logs = await api.getAiLogs(DEFAULT_SELLER_ID);
      setRecentLogs(logs.slice(0, 4));
    } catch {
      // Backend optional during offline preview
    }
  };

  useEffect(() => {
    loadContext();
  }, [refreshKey]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, loading]);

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
        text: data.result?.answer || "Berikut hasil analisis katalog marketplace.",
        cards: Array.isArray(data.result?.cards) ? data.result.cards : [],
        suggestions:
          Array.isArray(data.result?.followUpSuggestions) && data.result.followUpSuggestions.length > 0
            ? data.result.followUpSuggestions
            : INITIAL_SUGGESTIONS,
      };

      setMessages((prev) => [...prev, assistantMsg]);
      await loadContext();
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

  const handleDeleteLog = async (logId) => {
    if (deletingLogId === logId) return;
    setDeletingLogId(logId);
    setErrorMsg("");
    try {
      await api.deleteAiLog(logId);
      await loadContext();
    } catch (err) {
      if (err?.status === 404) {
        await loadContext();
      } else {
        setErrorMsg(err?.message || "Gagal menghapus riwayat.");
      }
    } finally {
      setDeletingLogId(null);
    }
  };

  const lastAssistantWithSuggestions = [...messages]
    .reverse()
    .find((m) => m.role === "assistant" && m.suggestions?.length > 0);
  const activeSuggestions = lastAssistantWithSuggestions?.suggestions || INITIAL_SUGGESTIONS;

  return (
    <section id="ai-consultation-section" className="toco-section toco-ai-shell">
      <div className="toco-section-header">
        <div>
          <div className="toco-eyebrow">KONSULTASI AI MARKETPLACE • FULL KATALOG</div>
          <h2 className="toco-section-title">Asisten AI Persaingan & Katalog</h2>
          <p className="toco-section-sub">
            Tanyakan perbandingan harga, produk kompetitor, atau siapa saja yang menjual barang serupa dalam 1 chat box.
          </p>
        </div>
      </div>

      <div className="toco-chatbox">
        <div className="toco-chat-messages">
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
                  <div className="toco-comp-grid">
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
                <p className="toco-chat-text">Menganalisis seluruh katalog marketplace...</p>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Pilihan Saran di Dalam Chat Box */}
        <div className="toco-chat-suggestions">
          <small>Saran pertanyaan:</small>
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

        {errorMsg && <div className="studio-alert error" style={{ margin: "0 14px 10px" }}>{errorMsg}</div>}

        <form className="toco-chat-input-row" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Tanya perbandingan harga, kompetitor, atau isi semua katalog..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={loading}
          />
          <button type="submit" className="toco-btn-yellow" disabled={loading || !inputText.trim()}>
            {loading ? "Mengirim..." : "Kirim"}
          </button>
        </form>
      </div>

      {recentLogs.length > 0 && (
        <div className="toco-ai-history" style={{ marginTop: "14px" }}>
          <small>Riwayat Konsultasi Terakhir ({recentLogs.length}):</small>
          <div className="toco-tag-row">
            {recentLogs.map((log) => (
              <span key={log.id} className="toco-tag">
                {log.taskType} ({log.provider}){" "}
                <button
                  type="button"
                  disabled={deletingLogId === log.id}
                  onClick={() => handleDeleteLog(log.id)}
                  style={{
                    border: "none",
                    background: "transparent",
                    cursor: deletingLogId === log.id ? "not-allowed" : "pointer",
                    opacity: deletingLogId === log.id ? 0.5 : 1,
                    color: "#b91c1c",
                    fontWeight: 700,
                  }}
                  title="Hapus riwayat"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
