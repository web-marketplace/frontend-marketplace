import { useEffect, useRef, useState } from "react";
import { api, DEFAULT_SELLER_ID } from "../api/client";
import TocominLogo from "./TocominLogo";

const formatRupiah = (num) => "Rp" + Number(num || 0).toLocaleString("id-ID");

const COPY = {
  id: {
    welcome: "Halo, saya Tocomin. Saya bantu urusan katalog, promosi, dan performa toko.",
    subtitle: "Asisten toko Anda",
    chatLabel: "Chat Tocomin",
    closeChat: "Tutup chat Tocomin",
    storefront: "ETALASE TOKO",
    stockLabel: "Stok",
    expand: "Perbesar",
    collapse: "Perkecil",
    apiError: "Gagal menghubungi layanan Tocomin.",
    suggestionsLabel: "Pertanyaan yang mungkin membantu",
    placeholder: "Tulis pertanyaan tentang toko Anda...",
    send: "Kirim",
    waiting: "Sedang menyiapkan jawaban...",
    visitStore: "Lihat toko",
    storeProducts: "Produk dari toko ini",
    loadingProducts: "Memuat produk toko...",
    emptyProducts: "Toko ini belum memiliki produk aktif.",
    closePreview: "Tutup etalase toko",
    assistantFallback: "Berikut hasil analisis dari Tocomin.",
    suggestions: ["Lihat ringkasan produk toko saya", "Buatkan ide promo untuk produk saya", "Produk apa yang cocok untuk Flash Sale?", "Bandingkan harga dengan kompetitor"],
  },
  en: {
    welcome: "Hi, I'm Tocomin. I can help with your catalog, promotions, and store performance.",
    subtitle: "Your store assistant",
    chatLabel: "Tocomin chat",
    closeChat: "Close Tocomin chat",
    storefront: "STORE FRONT",
    stockLabel: "Stock",
    expand: "Expand",
    collapse: "Collapse",
    apiError: "Couldn't reach Tocomin right now.",
    suggestionsLabel: "Suggested questions",
    placeholder: "Ask about your store...",
    send: "Send",
    waiting: "Preparing your answer...",
    visitStore: "Visit store",
    storeProducts: "Products from this store",
    loadingProducts: "Loading store products...",
    emptyProducts: "This store has no active products yet.",
    closePreview: "Close store preview",
    assistantFallback: "Here is Tocomin's analysis.",
    suggestions: ["Show my store catalog summary", "Suggest a promotion for my products", "Which product is best for a flash sale?", "Compare prices with competitors"],
  },
};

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

function filterCardsForQuery(query, cards) {
  const ignoredWords = new Set([
    "bandingkan", "perbandingan", "kompetitor", "pesaing", "harga", "murah", "mahal",
    "produk", "barang", "toko", "seller", "cari", "carikan", "tampilkan", "tolong",
    "dong", "yang", "untuk", "dari", "dengan", "saya", "lebih", "siapa", "jual",
  ]);
  const tokens = String(query || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 3 && !ignoredWords.has(token));
  if (tokens.length === 0) return [];

  return cards.filter((card) => {
    const targetTokens = String(card.compareToTitle || card.title || "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .split(/[^a-z0-9]+/)
      .filter((token) => token.length >= 2);
    const matchCount = tokens.filter((token) => targetTokens.includes(token)).length;
    return matchCount >= Math.min(2, tokens.length);
  });
}

export default function AiConsultationSection({ isOpen = false, onClose, refreshKey = 0 }) {
  const [language, setLanguage] = useState(() => {
    try { return localStorage.getItem("toco_tocomin_language") === "en" ? "en" : "id"; } catch { return "id"; }
  });
  const copy = COPY[language];
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "assistant",
      text: COPY[language].welcome,
      cards: [],
      suggestions: COPY[language].suggestions,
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
        language,
      });

      const assistantMsg = {
        id: `ai-${Date.now()}`,
        role: "assistant",
        provider: data.provider,
        text: data.result?.answer || COPY[language].assistantFallback,
        cards: filterCardsForQuery(trimmed, Array.isArray(data.result?.cards) ? data.result.cards : []),
        searchTarget: data.result?.cards?.[0]?.compareToTitle || "",
        suggestions:
          Array.isArray(data.result?.followUpSuggestions) && data.result.followUpSuggestions.length > 0
            ? data.result.followUpSuggestions
            : COPY[language].suggestions,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setErrorMsg(err?.message || COPY[language].apiError);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(inputText);
  };

  const handleLanguageChange = (nextLanguage) => {
    setLanguage(nextLanguage);
    try { localStorage.setItem("toco_tocomin_language", nextLanguage); } catch {}
    setMessages((current) => current.map((message) => message.role === "assistant"
      ? { ...message, ...(message.id === "welcome" ? { text: COPY[nextLanguage].welcome } : {}), suggestions: COPY[nextLanguage].suggestions }
      : message));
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
      setStorePreviewError(err?.message || (language === "en" ? "Couldn't load store products." : "Produk toko gagal dimuat."));
    } finally {
      setStorePreviewLoading(false);
    }
  };

  const lastAssistantWithSuggestions = [...messages]
    .reverse()
    .find((m) => m.role === "assistant" && m.suggestions?.length > 0);
  const activeSuggestions = lastAssistantWithSuggestions?.suggestions || copy.suggestions;

  return (
    <aside
      id="ai-consultation-section"
      className={`toco-ai-popover ${isExpanded ? "expanded" : ""}`}
      aria-label={copy.chatLabel}
    >
      <div className="toco-ai-popover-header">
        <div className="toco-ai-popover-title">
          <span className="ai-logo-mark"><TocominLogo /></span>
          <div>
            <strong>Tocomin</strong>
            <small>{copy.subtitle}</small>
          </div>
        </div>
        <div className="toco-ai-header-actions">
          <button
            type="button"
            className="toco-ai-popover-resize"
            aria-label={isExpanded ? copy.collapse : copy.expand}
            aria-pressed={isExpanded}
            title={isExpanded ? copy.collapse : copy.expand}
            onClick={() => setIsExpanded((expanded) => !expanded)}
          >
            {isExpanded ? copy.collapse : copy.expand}
          </button>
          <label className="toco-ai-language-control">
            <span className="sr-only">Bahasa chat</span>
            <select value={language} onChange={(event) => handleLanguageChange(event.target.value)} aria-label={language === "en" ? "Chat language" : "Bahasa chat"}>
              <option value="id">ID</option>
              <option value="en">EN</option>
            </select>
          </label>
          <button
          type="button"
          className="toco-ai-popover-close"
            aria-label={copy.closeChat}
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
                  <>
                  {msg.searchTarget && <p className="toco-ai-search-context">{language === "en" ? "Results for" : "Hasil untuk"}: <strong>{msg.searchTarget}</strong></p>}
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
                          <span className="toco-comp-visit">{copy.visitStore} <span aria-hidden="true">→</span></span>
                        </article>
                      );
                    })}
                  </div>
                  </>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="toco-chat-row assistant">
              <div className="toco-chat-bubble assistant toco-ai-thinking">
                <span className="toco-ai-thinking-dots" aria-hidden="true"><i /><i /><i /></span>
                <span>{copy.waiting}</span>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <div className="toco-chat-suggestions">
            <small>{copy.suggestionsLabel}</small>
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
            placeholder={copy.placeholder}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={loading}
          />
          <button type="submit" className="toco-btn-yellow" disabled={loading || !inputText.trim()}>
            {loading ? "..." : copy.send}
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
                <small>{copy.storefront}</small>
                <h3>{storePreview.storeName}</h3>
              </div>
              <button type="button" className="toco-ai-popover-close" aria-label={copy.closePreview} onClick={() => setStorePreview(null)}>×</button>
            </header>
            <div className="toco-store-preview-body">
              <p className="toco-store-preview-note">{copy.storeProducts}</p>
              {storePreviewLoading ? <p className="toco-store-preview-empty">{copy.loadingProducts}</p> : storePreviewError ? <p className="toco-store-preview-empty">{storePreviewError}</p> : storeProducts.length === 0 ? <p className="toco-store-preview-empty">{copy.emptyProducts}</p> : (
                <div className="toco-store-product-list">
                  {storeProducts.map((product) => (
                    <article className="toco-store-product" key={product.id}>
                      <div><strong>{product.title}</strong><small>{product.category} · {copy.stockLabel} {product.stock}</small></div>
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
