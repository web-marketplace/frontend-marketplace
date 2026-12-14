import { useEffect, useState } from "react";
import { api, DEFAULT_SELLER_ID } from "../api/client";

const formatRupiah = (num) => "Rp" + Number(num || 0).toLocaleString("id-ID");

export default function AiConsultationSection({ refreshKey = 0, onProductsChanged }) {
  const [mode, setMode] = useState("chat"); // chat | copy | price
  const [products, setProducts] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [result, setResult] = useState(null);
  const [recentLogs, setRecentLogs] = useState([]);

  // Inputs
  const [question, setQuestion] = useState("Kak, produk ini ready dan bisa dikirim hari ini?");
  const [productName, setProductName] = useState("Kopi Susu Gula Aren");
  const [category, setCategory] = useState("Signature Coffee");
  const [features, setFeatures] = useState("Espresso house blend, Gula aren organik, Susu segar");
  const [costPrice, setCostPrice] = useState("10000");
  const [competitorPrices, setCompetitorPrices] = useState("19000, 22000");

  const loadContext = async () => {
    try {
      const [prods, logs] = await Promise.all([
        api.getProducts(DEFAULT_SELLER_ID),
        api.getAiLogs(DEFAULT_SELLER_ID),
      ]);
      setProducts(prods);
      setRecentLogs(logs.slice(0, 4));
      if (prods.length > 0 && !selectedProductId) {
        setSelectedProductId(prods[0].id);
      }
    } catch {
      // Backend optional during offline preview
    }
  };

  useEffect(() => {
    loadContext();
  }, [refreshKey]);

  const handleDeleteLog = async (logId) => {
    try {
      await api.deleteAiLog(logId);
      await loadContext();
    } catch (err) {
      setErrorMsg(err?.message || "Gagal menghapus riwayat.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    try {
      let data;
      if (mode === "chat") {
        data = await api.generateChatReply({
          sellerId: DEFAULT_SELLER_ID,
          productId: selectedProductId || undefined,
          buyerMessage: question,
          tone: "FRIENDLY",
        });
      } else if (mode === "copy") {
        data = await api.generateListingCopy({
          sellerId: DEFAULT_SELLER_ID,
          productId: selectedProductId || undefined,
          productName,
          category,
          keyFeatures: features
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        });
      } else {
        data = await api.generatePriceRecommendation({
          sellerId: DEFAULT_SELLER_ID,
          productName,
          category,
          costPrice: Number(costPrice) || undefined,
          competitorPrices: competitorPrices
            .split(",")
            .map((s) => Number(s.trim()))
            .filter((n) => n > 0),
        });
      }
      setResult({ mode, ...data });
      await loadContext();
    } catch (err) {
      setErrorMsg(err?.message || "Gagal menghubungi AI Backend.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="ai-consultation-section" className="toco-section toco-ai-shell">
      <div className="toco-section-header">
        <div>
          <div className="toco-eyebrow">ASISTEN AI SELLER</div>
          <h2 className="toco-section-title">Tempat Bertanya & Konsultasi AI</h2>
          <p className="toco-section-sub">
            Konsultasi strategi harga, buat judul & deskripsi jualan, atau susun balasan chat pembeli otomatis.
          </p>
        </div>

        <div className="toco-pill-group">
          <button
            type="button"
            className={`toco-pill ${mode === "chat" ? "active" : ""}`}
            onClick={() => setMode("chat")}
          >
            💬 Tanya / Balas Chat
          </button>
          <button
            type="button"
            className={`toco-pill ${mode === "copy" ? "active" : ""}`}
            onClick={() => setMode("copy")}
          >
            ✍️ Judul & Deskripsi
          </button>
          <button
            type="button"
            className={`toco-pill ${mode === "price" ? "active" : ""}`}
            onClick={() => setMode("price")}
          >
            🏷️ Konsultasi Harga
          </button>
        </div>
      </div>

      <div className="toco-ai-grid">
        <form className="toco-ai-form" onSubmit={handleSubmit}>
          {products.length > 0 && mode !== "price" && (
            <label className="toco-field">
              <span>Produk Terkait</span>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
              >
                <option value="">-- Pilih Produk --</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({formatRupiah(p.price)} • Stok {p.stock})
                  </option>
                ))}
              </select>
            </label>
          )}

          {mode === "chat" && (
            <label className="toco-field">
              <span>Pertanyaan Pembeli / Topik Konsultasi</span>
              <textarea
                rows={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Tulis pertanyaan pembeli atau hal yang ingin ditanyakan ke AI..."
                required
              />
            </label>
          )}

          {mode === "copy" && (
            <>
              <label className="toco-field">
                <span>Nama Produk</span>
                <input
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  required
                />
              </label>
              <label className="toco-field">
                <span>Kategori</span>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                />
              </label>
              <label className="toco-field">
                <span>Keunggulan Produk (pisahkan dengan koma)</span>
                <input
                  type="text"
                  value={features}
                  onChange={(e) => setFeatures(e.target.value)}
                />
              </label>
            </>
          )}

          {mode === "price" && (
            <>
              <label className="toco-field">
                <span>Nama Produk</span>
                <input
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  required
                />
              </label>
              <div className="toco-field-row">
                <label className="toco-field">
                  <span>Modal / HPP (Rp)</span>
                  <input
                    type="number"
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                  />
                </label>
                <label className="toco-field">
                  <span>Harga Kompetitor (koma)</span>
                  <input
                    type="text"
                    value={competitorPrices}
                    onChange={(e) => setCompetitorPrices(e.target.value)}
                  />
                </label>
              </div>
            </>
          )}

          <button type="submit" className="toco-btn-yellow full" disabled={loading}>
            {loading ? "AI sedang menganalisis..." : "✨ Konsultasi Sekarang"}
          </button>

          {errorMsg && <div className="studio-alert error">{errorMsg}</div>}
        </form>

        <div className="toco-ai-output">
          <div className="toco-ai-output-head">
            <strong>Jawaban Asisten AI</strong>
            {result?.provider && <span className="toco-provider-badge">{result.provider}</span>}
          </div>

          {!result ? (
            <p className="muted">
              Pilih mode di atas lalu klik <b>Konsultasi Sekarang</b> untuk mendapatkan rekomendasi langsung dari backend AI.
            </p>
          ) : result.mode === "chat" ? (
            <div className="toco-ai-answer">
              <p className="toco-ai-bubble">{result.result.suggestedReply}</p>
              {result.result.quickAlternatives?.length > 0 && (
                <div className="toco-ai-alts">
                  <small>Alternatif cepat:</small>
                  <ul>
                    {result.result.quickAlternatives.map((alt, i) => (
                      <li key={i}>{alt}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : result.mode === "copy" ? (
            <div className="toco-ai-answer">
              <p><strong>Judul:</strong> {result.result.suggestedTitle}</p>
              <p style={{ whiteSpace: "pre-line", marginTop: "6px" }}>
                {result.result.suggestedDescription}
              </p>
              <div className="toco-tag-row">
                {result.result.hashtags?.map((tag, i) => (
                  <span key={i} className="toco-tag">{tag}</span>
                ))}
              </div>
            </div>
          ) : (
            <div className="toco-ai-answer">
              <div className="toco-price-boxes">
                <div>
                  <small>Minimum</small>
                  <strong>{formatRupiah(result.result.minPrice)}</strong>
                </div>
                <div className="highlight">
                  <small>Rekomendasi</small>
                  <strong>{formatRupiah(result.result.recommendedPrice)}</strong>
                </div>
                <div>
                  <small>Maksimum</small>
                  <strong>{formatRupiah(result.result.maxPrice)}</strong>
                </div>
              </div>
              <p style={{ marginTop: "8px" }}>{result.result.reasoning}</p>
            </div>
          )}

          {recentLogs.length > 0 && (
            <div className="toco-ai-history">
              <small>Riwayat Konsultasi Terakhir ({recentLogs.length}):</small>
              <div className="toco-tag-row">
                {recentLogs.map((log) => (
                  <span key={log.id} className="toco-tag">
                    {log.taskType} ({log.provider}){" "}
                    <button
                      type="button"
                      onClick={() => handleDeleteLog(log.id)}
                      style={{ border: "none", background: "transparent", cursor: "pointer", color: "#b91c1c", fontWeight: 700 }}
                      title="Hapus riwayat"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
