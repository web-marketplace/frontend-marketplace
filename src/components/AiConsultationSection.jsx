import { useEffect, useRef, useState } from "react";
import { api, DEFAULT_SELLER_ID } from "../api/client";

const formatRupiah = (num) => "Rp" + Number(num || 0).toLocaleString("id-ID");

const INITIAL_SUGGESTIONS = [
  "Lihat ringkasan produk toko saya",
  "Buatkan ide promo untuk produk saya",
  "Produk apa yang cocok untuk Flash Sale?",
  "Bandingkan harga dengan kompetitor",
];

function renderAnswer(text) {
  const blocks = String(text || "").trim().split(/\n\s*\n/).filter(Boolean);
  return blocks.map((block, index) => {
    const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
    const isList = lines.length > 0 && lines.every((line) => /^([-•*]|\d+[.)])\s+/.test(line));
    if (isList) {
      return <ul className="toco-ai-answer-list" key={index}>{lines.map((line, lineIndex) => <li key={lineIndex}>{line.replace(/^([-•*]|\d+[.)])\s+/, "")}</li>)}</ul>;
    }
    return <p className="toco-chat-text" key={index}>{lines.join(" ")}</p>;
  });
}

export default function AiConsultationSection({ isOpen = false, onClose, refreshKey = 0 }) {
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "assistant",
      text: "Halo, saya Tocomin. Saya bantu urusan katalog, promosi, dan performa toko.",
      cards: [],
      suggestions: INITIAL_SUGGESTIONS,
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);
  const [storePreview, setStorePreview] = useState(null);
  const [storeProducts, setStoreProducts] = useState([]);
  const [storePreviewLoading, setStorePreviewLoading] = useState(false);
  const [storePreviewError, setStorePreviewError] = useState("");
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

  const openStorePreview = async (card) => {
    setStorePreview(card);
    setStoreProducts([]);
    setStorePreviewError("");
    setStorePreviewLoading(true);
    try {
      const products = await api.getProducts(card.sellerId);
      setStoreProducts(Array.isArray(products) ? products : []);
    } catch (err) {
      setStorePreviewError(err?.message || "Produk toko gagal dimuat.");
    } finally {
      setStorePreviewLoading(false);
    }
  };

  const lastAssistantWithSuggestions = [...messages]
    .reverse()
    .find((m) => m.role === "assistant" && m.suggestions?.length > 0);
  const activeSuggestions = lastAssistantWithSuggestions?.suggestions || INITIAL_SUGGESTIONS;

  return (
    <aside
      id="ai-consultation-section"
      className={`toco-ai-popover ${isExpanded ? "expanded" : ""}`}
      aria-label="Chat Tocomin"
    >
      <div className="toco-ai-popover-header">
        <div className="toco-ai-popover-title">
          <span className="ai-logo-mark" aria-hidden="true">T</span>
          <div>
            <strong>Tocomin</strong>
            <small>Asisten toko Anda</small>
          </div>
        </div>
        <div className="toco-ai-header-actions">
          <button
            type="button"
            className="toco-ai-popover-resize"
            aria-label={isExpanded ? "Perkecil" : "Perbesar"}
            aria-pressed={isExpanded}
            title={isExpanded ? "Perkecil" : "Perbesar"}
            onClick={() => setIsExpanded((expanded) => !expanded)}
          >
            {isExpanded ? "Perkecil" : "Perbesar"}
          </button>
          <button
          type="button"
          className="toco-ai-popover-close"
          aria-label="Tutup chat Tocomin"
          onClick={onClose}
        >
          ×
        </button>
        </div>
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
                <div className="toco-ai-answer">{renderAnswer(msg.text)}</div>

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
                        <article
                          key={card.id}
                          className="toco-comp-card toco-comp-card-clickable"
                          role="link"
                          tabIndex={0}
                          aria-label={`Lihat toko ${card.storeName}`}
                          onClick={() => openStorePreview(card)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              openStorePreview(card);
                            }
                          }}
                        >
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
                          <span className="toco-comp-visit">Lihat toko <span aria-hidden="true">→</span></span>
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
              <div className="toco-chat-bubble assistant toco-ai-thinking">
                <span className="toco-ai-thinking-dots" aria-hidden="true"><i /><i /><i /></span>
                <span>Sedang menyiapkan jawaban...</span>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <div className="toco-chat-suggestions">
            <small>Pertanyaan yang mungkin membantu</small>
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
            placeholder="Tulis pertanyaan tentang toko Anda..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={loading}
          />
          <button type="submit" className="toco-btn-yellow" disabled={loading || !inputText.trim()}>
            {loading ? "..." : "Kirim"}
          </button>
        </form>
      </div>
      {storePreview && (
        <div className="toco-store-preview-backdrop" onClick={() => setStorePreview(null)}>
          <section
            className="toco-store-preview"
            role="dialog"
            aria-modal="true"
            aria-label={`Toko ${storePreview.storeName}`}
            onClick={(event) => event.stopPropagation()}
          >
            <header className="toco-store-preview-header">
              <div>
                <small>ETALASE TOKO</small>
                <h3>{storePreview.storeName}</h3>
              </div>
              <button type="button" className="toco-ai-popover-close" aria-label="Tutup etalase toko" onClick={() => setStorePreview(null)}>×</button>
            </header>
            <div className="toco-store-preview-body">
              <p className="toco-store-preview-note">Produk dari toko ini</p>
              {storePreviewLoading ? <p className="toco-store-preview-empty">Memuat produk toko...</p> : storePreviewError ? <p className="toco-store-preview-empty">{storePreviewError}</p> : storeProducts.length === 0 ? <p className="toco-store-preview-empty">Toko ini belum memiliki produk aktif.</p> : (
                <div className="toco-store-product-list">
                  {storeProducts.map((product) => (
                    <article className="toco-store-product" key={product.id}>
                      <div><strong>{product.title}</strong><small>{product.category} · Stok {product.stock}</small></div>
                      <b>{formatRupiah(product.price)}</b>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </aside>
  );
}
