import { useEffect, useState } from "react";
import { api, DEFAULT_SELLER_ID } from "../api/client";

const formatRupiah = (num) => "Rp" + Number(num || 0).toLocaleString("id-ID");

export default function SellerStudioModal({
  isOpen,
  initialTab = "live",
  onClose,
  onFlashSaleChanged,
  onLiveVideoChanged,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [products, setProducts] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // 1. Live & Short Video State
  const [liveSessions, setLiveSessions] = useState([]);
  const [shortVideos, setShortVideos] = useState([]);
  const [liveTitle, setLiveTitle] = useState("");
  const [liveProductId, setLiveProductId] = useState("");
  const [videoTitle, setVideoTitle] = useState("");
  const [videoUrl, setVideoUrl] = useState("https://example.com/videos/promo.mp4");
  const [videoProductId, setVideoProductId] = useState("");

  // 2. Flash Sale State
  const [flashSales, setFlashSales] = useState([]);
  const [fsTitle, setFsTitle] = useState("");
  const [fsProductId, setFsProductId] = useState("");
  const [fsPromoPrice, setFsPromoPrice] = useState("12000");
  const [fsQuota, setFsQuota] = useState("15");

  // 3. AI Seller Assistant State
  const [aiSubTab, setAiSubTab] = useState("copy");
  const [aiLogs, setAiLogs] = useState([]);
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const [copyProductId, setCopyProductId] = useState("");
  const [copyName, setCopyName] = useState("Kopi Susu Gula Aren");
  const [copyCategory, setCopyCategory] = useState("Signature Coffee");
  const [copyFeatures, setCopyFeatures] = useState("Espresso house blend, Gula aren organik, Susu segar");

  const [priceName, setPriceName] = useState("Kopi Susu Gula Aren");
  const [priceCost, setPriceCost] = useState("10000");
  const [priceCompetitors, setPriceCompetitors] = useState("19000, 22000");

  const [chatProductId, setChatProductId] = useState("");
  const [chatBuyerMsg, setChatBuyerMsg] = useState("Kak, kopi susu gula aren ready dan bisa ambil sekarang?");

  const notifySuccess = (msg) => {
    setErrorMsg("");
    setSuccessMsg(msg);
  };

  const notifyError = (err) => {
    setSuccessMsg("");
    setErrorMsg(err?.message || "Terjadi kesalahan saat menghubungi backend.");
  };

  const loadAll = async () => {
    try {
      const [prods, lives, videos, sales, logs] = await Promise.all([
        api.getProducts(),
        api.getLiveSessions(),
        api.getShortVideos(),
        api.getFlashSales(),
        api.getAiLogs(),
      ]);
      setProducts(prods);
      setLiveSessions(lives);
      setShortVideos(videos);
      setFlashSales(sales);
      setAiLogs(logs);

      if (prods.length > 0) {
        setLiveProductId((prev) => prev || prods[0].id);
        setVideoProductId((prev) => prev || prods[0].id);
        setFsProductId((prev) => prev || prods[0].id);
        setCopyProductId((prev) => prev || prods[0].id);
        setChatProductId((prev) => prev || prods[0].id);
      }
      setErrorMsg("");
    } catch (err) {
      notifyError(err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      loadAll();
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  // --- Handlers: Live & Video ---
  const handleCreateLive = async (e) => {
    e.preventDefault();
    if (!liveTitle.trim()) return;
    try {
      await api.createLiveSession({
        sellerId: DEFAULT_SELLER_ID,
        title: liveTitle.trim(),
        productIds: liveProductId ? [liveProductId] : [],
      });
      setLiveTitle("");
      await loadAll();
      onLiveVideoChanged?.();
      notifySuccess("Sesi live berhasil dibuat.");
    } catch (err) {
      notifyError(err);
    }
  };

  const handleLiveStatus = async (id, status) => {
    try {
      await api.updateLiveStatus(id, status);
      await loadAll();
      onLiveVideoChanged?.();
      notifySuccess(`Status live diubah menjadi ${status}.`);
    } catch (err) {
      notifyError(err);
    }
  };

  const handleDeleteLive = async (id) => {
    try {
      await api.deleteLiveSession(id);
      await loadAll();
      onLiveVideoChanged?.();
      notifySuccess("Sesi live dihapus.");
    } catch (err) {
      notifyError(err);
    }
  };

  const handleCreateVideo = async (e) => {
    e.preventDefault();
    if (!videoTitle.trim() || !videoUrl.trim()) return;
    try {
      await api.createShortVideo({
        sellerId: DEFAULT_SELLER_ID,
        productId: videoProductId || null,
        title: videoTitle.trim(),
        videoUrl: videoUrl.trim(),
        status: "PUBLISHED",
      });
      setVideoTitle("");
      await loadAll();
      onLiveVideoChanged?.();
      notifySuccess("Video pendek berhasil dipublikasikan.");
    } catch (err) {
      notifyError(err);
    }
  };

  const handleLikeVideo = async (id) => {
    try {
      await api.likeShortVideo(id);
      await loadAll();
    } catch (err) {
      notifyError(err);
    }
  };

  const handleDeleteVideo = async (id) => {
    try {
      await api.deleteShortVideo(id);
      await loadAll();
      onLiveVideoChanged?.();
      notifySuccess("Video pendek dihapus.");
    } catch (err) {
      notifyError(err);
    }
  };

  // --- Handlers: Flash Sale ---
  const handleCreateFlashSale = async (e) => {
    e.preventDefault();
    if (!fsTitle.trim() || !fsProductId) return;
    try {
      const startAt = new Date();
      const endAt = new Date(startAt.getTime() + 2 * 60 * 60 * 1000);
      await api.createFlashSale({
        sellerId: DEFAULT_SELLER_ID,
        title: fsTitle.trim(),
        startAt: startAt.toISOString(),
        endAt: endAt.toISOString(),
        status: "ACTIVE",
        items: [
          {
            productId: fsProductId,
            promoPrice: Number(fsPromoPrice),
            quota: Number(fsQuota),
            maxPerBuyer: 2,
          },
        ],
      });
      setFsTitle("");
      await loadAll();
      onFlashSaleChanged?.();
      notifySuccess("Campaign Flash Sale dibuat & aktif.");
    } catch (err) {
      notifyError(err);
    }
  };

  const handleToggleFlashSaleStatus = async (fs) => {
    try {
      const nextStatus = fs.status === "ACTIVE" ? "ENDED" : "ACTIVE";
      await api.updateFlashSale(fs.id, { status: nextStatus });
      await loadAll();
      onFlashSaleChanged?.();
      notifySuccess(`Status Flash Sale diubah ke ${nextStatus}.`);
    } catch (err) {
      notifyError(err);
    }
  };

  const handleDeleteFlashSale = async (id) => {
    try {
      await api.deleteFlashSale(id);
      await loadAll();
      onFlashSaleChanged?.();
      notifySuccess("Campaign Flash Sale dihapus.");
    } catch (err) {
      notifyError(err);
    }
  };

  // --- Handlers: AI Seller Assistant ---
  const handleRunAi = async (e) => {
    e.preventDefault();
    setAiLoading(true);
    setErrorMsg("");
    try {
      let data;
      if (aiSubTab === "copy") {
        data = await api.generateListingCopy({
          sellerId: DEFAULT_SELLER_ID,
          productId: copyProductId || undefined,
          productName: copyName,
          category: copyCategory,
          keyFeatures: copyFeatures
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        });
      } else if (aiSubTab === "price") {
        data = await api.generatePriceRecommendation({
          sellerId: DEFAULT_SELLER_ID,
          productName: priceName,
          category: copyCategory,
          costPrice: Number(priceCost) || undefined,
          competitorPrices: priceCompetitors
            .split(",")
            .map((s) => Number(s.trim()))
            .filter((n) => n > 0),
        });
      } else {
        data = await api.generateChatReply({
          sellerId: DEFAULT_SELLER_ID,
          productId: chatProductId || undefined,
          buyerMessage: chatBuyerMsg,
          tone: "FRIENDLY",
        });
      }
      setAiResult(data);
      const logs = await api.getAiLogs();
      setAiLogs(logs);
      notifySuccess(`Berhasil generate via provider ${data.provider}.`);
    } catch (err) {
      notifyError(err);
    } finally {
      setAiLoading(false);
    }
  };

  const [deletingAiLogId, setDeletingAiLogId] = useState(null);

  const handleDeleteAiLog = async (id) => {
    if (deletingAiLogId === id) return;
    setDeletingAiLogId(id);
    try {
      await api.deleteAiLog(id);
      const logs = await api.getAiLogs();
      setAiLogs(logs);
    } catch (err) {
      if (err?.status === 404) {
        const logs = await api.getAiLogs();
        setAiLogs(logs);
      } else {
        notifyError(err);
      }
    } finally {
      setDeletingAiLogId(null);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card studio-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <strong>Seller Studio (Live API)</strong>
            <p className="muted">Kelola Live & Video, Flash Sale, dan AI Assistant Seller</p>
          </div>
          <button type="button" className="btn-close" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="studio-tabs">
          <button
            type="button"
            className={`studio-tab ${activeTab === "live" ? "active" : ""}`}
            onClick={() => setActiveTab("live")}
          >
            🎥 Live & Short Video
          </button>
          <button
            type="button"
            className={`studio-tab ${activeTab === "flash" ? "active" : ""}`}
            onClick={() => setActiveTab("flash")}
          >
            ⚡ Flash Sale
          </button>
          <button
            type="button"
            className={`studio-tab ${activeTab === "ai" ? "active" : ""}`}
            onClick={() => setActiveTab("ai")}
          >
            🤖 AI Seller
          </button>
        </div>

        {errorMsg && <div className="studio-alert error">{errorMsg}</div>}
        {successMsg && <div className="studio-alert success">{successMsg}</div>}

        <div className="studio-body">
          {/* TAB 1: LIVE & SHORT VIDEO */}
          {activeTab === "live" && (
            <div className="studio-grid">
              <div className="studio-section">
                <h4>Buat Sesi Live</h4>
                <form className="studio-form" onSubmit={handleCreateLive}>
                  <input
                    type="text"
                    placeholder="Judul sesi live (misal: Live Seduh Sore)"
                    value={liveTitle}
                    onChange={(e) => setLiveTitle(e.target.value)}
                    required
                  />
                  <select
                    value={liveProductId}
                    onChange={(e) => setLiveProductId(e.target.value)}
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({formatRupiah(p.price)})
                      </option>
                    ))}
                  </select>
                  <button type="submit" className="btn-primary">
                    + Jadwalkan Live
                  </button>
                </form>

                <div className="studio-list">
                  {liveSessions.map((s) => (
                    <div key={s.id} className="studio-item-card">
                      <div>
                        <strong>{s.title}</strong>
                        <small className="muted">
                          Status: <b>{s.status}</b> • Stream Key: <code>{s.streamKey}</code>
                        </small>
                      </div>
                      <div className="studio-actions">
                        {s.status !== "LIVE" && (
                          <button type="button" onClick={() => handleLiveStatus(s.id, "LIVE")}>
                            Mulai
                          </button>
                        )}
                        {s.status === "LIVE" && (
                          <button type="button" onClick={() => handleLiveStatus(s.id, "ENDED")}>
                            Akhiri
                          </button>
                        )}
                        <button type="button" className="danger" onClick={() => handleDeleteLive(s.id)}>
                          Hapus
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="studio-section">
                <h4>Upload Video Pendek</h4>
                <form className="studio-form" onSubmit={handleCreateVideo}>
                  <input
                    type="text"
                    placeholder="Judul video pendek"
                    value={videoTitle}
                    onChange={(e) => setVideoTitle(e.target.value)}
                    required
                  />
                  <input
                    type="url"
                    placeholder="URL video (https://...)"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    required
                  />
                  <select
                    value={videoProductId}
                    onChange={(e) => setVideoProductId(e.target.value)}
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        Tautkan: {p.title}
                      </option>
                    ))}
                  </select>
                  <button type="submit" className="btn-primary">
                    + Publish Video
                  </button>
                </form>

                <div className="studio-list">
                  {shortVideos.map((v) => (
                    <div key={v.id} className="studio-item-card">
                      <div>
                        <strong>{v.title}</strong>
                        <small className="muted">
                          {v.status} • ❤️ {v.likeCount} • {v.product?.title || "Tanpa produk"}
                        </small>
                      </div>
                      <div className="studio-actions">
                        <button type="button" onClick={() => handleLikeVideo(v.id)}>
                          ❤️ Like
                        </button>
                        <button type="button" className="danger" onClick={() => handleDeleteVideo(v.id)}>
                          Hapus
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: FLASH SALE */}
          {activeTab === "flash" && (
            <div className="studio-section">
              <h4>Buat Campaign Flash Sale Baru</h4>
              <form className="studio-form inline" onSubmit={handleCreateFlashSale}>
                <input
                  type="text"
                  placeholder="Nama campaign (misal: Flash Sale Sore)"
                  value={fsTitle}
                  onChange={(e) => setFsTitle(e.target.value)}
                  required
                />
                <select value={fsProductId} onChange={(e) => setFsProductId(e.target.value)}>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} (Normal {formatRupiah(p.price)})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  placeholder="Harga Promo"
                  value={fsPromoPrice}
                  onChange={(e) => setFsPromoPrice(e.target.value)}
                  min={1000}
                  required
                />
                <input
                  type="number"
                  placeholder="Kuota"
                  value={fsQuota}
                  onChange={(e) => setFsQuota(e.target.value)}
                  min={1}
                  required
                />
                <button type="submit" className="btn-primary">
                  + Buat Flash Sale
                </button>
              </form>

              <div className="studio-list">
                {flashSales.map((fs) => (
                  <div key={fs.id} className="studio-item-card">
                    <div>
                      <strong>{fs.title}</strong>
                      <small className="muted">
                        Status: <b>{fs.status}</b> • {fs.items?.length || 0} item promo
                      </small>
                      {fs.items?.map((item) => (
                        <div key={item.id} className="muted" style={{ fontSize: "12px" }}>
                          • {item.product?.title}: {formatRupiah(item.promoPrice)} (Terjual {item.soldCount}/{item.quota})
                        </div>
                      ))}
                    </div>
                    <div className="studio-actions">
                      <button type="button" onClick={() => handleToggleFlashSaleStatus(fs)}>
                        {fs.status === "ACTIVE" ? "Akhiri" : "Aktifkan"}
                      </button>
                      <button type="button" className="danger" onClick={() => handleDeleteFlashSale(fs.id)}>
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: AI SELLER ASSISTANT */}
          {activeTab === "ai" && (
            <div className="studio-section">
              <div className="studio-subtabs">
                <button
                  type="button"
                  className={aiSubTab === "copy" ? "active" : ""}
                  onClick={() => setAiSubTab("copy")}
                >
                  Judul & Deskripsi
                </button>
                <button
                  type="button"
                  className={aiSubTab === "price" ? "active" : ""}
                  onClick={() => setAiSubTab("price")}
                >
                  Rekomendasi Harga
                </button>
                <button
                  type="button"
                  className={aiSubTab === "chat" ? "active" : ""}
                  onClick={() => setAiSubTab("chat")}
                >
                  Auto-Reply Chat
                </button>
              </div>

              <form className="studio-form" onSubmit={handleRunAi}>
                {aiSubTab === "copy" && (
                  <>
                    <select value={copyProductId} onChange={(e) => setCopyProductId(e.target.value)}>
                      <option value="">-- Opsional: Kaitkan ke Produk --</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Nama produk"
                      value={copyName}
                      onChange={(e) => setCopyName(e.target.value)}
                      required
                    />
                    <input
                      type="text"
                      placeholder="Kategori"
                      value={copyCategory}
                      onChange={(e) => setCopyCategory(e.target.value)}
                    />
                    <input
                      type="text"
                      placeholder="Fitur utama (pisahkan koma)"
                      value={copyFeatures}
                      onChange={(e) => setCopyFeatures(e.target.value)}
                    />
                  </>
                )}

                {aiSubTab === "price" && (
                  <>
                    <input
                      type="text"
                      placeholder="Nama produk"
                      value={priceName}
                      onChange={(e) => setPriceName(e.target.value)}
                      required
                    />
                    <input
                      type="number"
                      placeholder="Harga modal / HPP (Rp)"
                      value={priceCost}
                      onChange={(e) => setPriceCost(e.target.value)}
                    />
                    <input
                      type="text"
                      placeholder="Harga kompetitor (pisahkan koma, misal: 19000, 22000)"
                      value={priceCompetitors}
                      onChange={(e) => setPriceCompetitors(e.target.value)}
                    />
                  </>
                )}

                {aiSubTab === "chat" && (
                  <>
                    <select value={chatProductId} onChange={(e) => setChatProductId(e.target.value)}>
                      <option value="">-- Opsional: Konteks Produk --</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} (Stok {p.stock})
                        </option>
                      ))}
                    </select>
                    <textarea
                      rows={3}
                      placeholder="Pesan dari pembeli..."
                      value={chatBuyerMsg}
                      onChange={(e) => setChatBuyerMsg(e.target.value)}
                      required
                    />
                  </>
                )}

                <button type="submit" className="btn-primary" disabled={aiLoading}>
                  {aiLoading ? "Memproses AI..." : "✨ Generate dengan AI"}
                </button>
              </form>

              {aiResult && (
                <div className="ai-result-box">
                  <strong>Hasil AI ({aiResult.provider}):</strong>
                  <pre>{JSON.stringify(aiResult.result, null, 2)}</pre>
                </div>
              )}

              <h4 style={{ marginTop: "16px" }}>Riwayat Generate AI ({aiLogs.length})</h4>
              <div className="studio-list">
                {aiLogs.slice(0, 5).map((log) => (
                  <div key={log.id} className="studio-item-card">
                    <div>
                      <strong>{log.taskType}</strong>
                      <small className="muted">
                        Provider: {log.provider} • {new Date(log.createdAt).toLocaleString("id-ID")}
                      </small>
                    </div>
                    <div className="studio-actions">
                      <button
                        type="button"
                        className="danger"
                        disabled={deletingAiLogId === log.id}
                        onClick={() => handleDeleteAiLog(log.id)}
                      >
                        {deletingAiLogId === log.id ? "Menghapus..." : "Hapus"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
