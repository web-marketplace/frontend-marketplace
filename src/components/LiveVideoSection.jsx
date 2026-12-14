import { useEffect, useState } from "react";
import { api, DEFAULT_SELLER_ID } from "../api/client";

const formatRupiah = (num) => "Rp" + Number(num || 0).toLocaleString("id-ID");

export default function LiveVideoSection({ refreshKey = 0 }) {
  const [products, setProducts] = useState([]);
  const [liveSessions, setLiveSessions] = useState([]);
  const [shortVideos, setShortVideos] = useState([]);
  const [isBackendOnline, setIsBackendOnline] = useState(true);
  const [liveMsg, setLiveMsg] = useState({ type: "", text: "" });
  const [videoMsg, setVideoMsg] = useState({ type: "", text: "" });

  // Live Session Manual CRUD Form
  const [editingLiveId, setEditingLiveId] = useState(null);
  const [liveTitle, setLiveTitle] = useState("");
  const [liveDesc, setLiveDesc] = useState("");
  const [liveProductId, setLiveProductId] = useState("");

  // Short Video Manual CRUD Form
  const [editingVideoId, setEditingVideoId] = useState(null);
  const [videoTitle, setVideoTitle] = useState("");
  const [videoCaption, setVideoCaption] = useState("");
  const [videoUrl, setVideoUrl] = useState("https://example.com/videos/promo-jualan.mp4");
  const [videoDuration, setVideoDuration] = useState("30");
  const [videoStatus, setVideoStatus] = useState("PUBLISHED");
  const [videoProductId, setVideoProductId] = useState("");

  const loadData = async () => {
    try {
      const [prods, lives, videos] = await Promise.all([
        api.getProducts(DEFAULT_SELLER_ID),
        api.getLiveSessions(DEFAULT_SELLER_ID),
        api.getShortVideos(DEFAULT_SELLER_ID),
      ]);
      setProducts(prods);
      setLiveSessions(lives);
      setShortVideos(videos);
      setIsBackendOnline(true);
      if (prods.length > 0) {
        setLiveProductId((prev) => prev || prods[0].id);
        setVideoProductId((prev) => prev || prods[0].id);
      }
    } catch {
      setIsBackendOnline(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [refreshKey]);

  // --- Live Session CRUD ---
  const resetLiveForm = () => {
    setEditingLiveId(null);
    setLiveTitle("");
    setLiveDesc("");
  };

  const handleSaveLive = async (e) => {
    e.preventDefault();
    if (!liveTitle.trim()) return;
    try {
      if (editingLiveId) {
        await api.updateLiveSession(editingLiveId, {
          title: liveTitle.trim(),
          description: liveDesc.trim(),
        });
        setLiveMsg({ type: "success", text: "Sesi live berhasil diperbarui." });
      } else {
        await api.createLiveSession({
          sellerId: DEFAULT_SELLER_ID,
          title: liveTitle.trim(),
          description: liveDesc.trim(),
          productIds: liveProductId ? [liveProductId] : [],
        });
        setLiveMsg({ type: "success", text: "Sesi live baru berhasil dibuat." });
      }
      resetLiveForm();
      await loadData();
    } catch (err) {
      setLiveMsg({ type: "error", text: err.message });
    }
  };

  const handleEditLive = (session) => {
    setEditingLiveId(session.id);
    setLiveTitle(session.title);
    setLiveDesc(session.description || "");
  };

  const handleToggleLiveStatus = async (session) => {
    const nextStatus = session.status === "LIVE" ? "ENDED" : "LIVE";
    try {
      await api.updateLiveStatus(session.id, nextStatus);
      await loadData();
      setLiveMsg({ type: "success", text: `Status live diubah menjadi ${nextStatus}.` });
    } catch (err) {
      setLiveMsg({ type: "error", text: err.message });
    }
  };

  const handleDeleteLive = async (id) => {
    try {
      await api.deleteLiveSession(id);
      if (editingLiveId === id) resetLiveForm();
      await loadData();
      setLiveMsg({ type: "success", text: "Sesi live dihapus." });
    } catch (err) {
      setLiveMsg({ type: "error", text: err.message });
    }
  };

  // --- Short Video CRUD ---
  const resetVideoForm = () => {
    setEditingVideoId(null);
    setVideoTitle("");
    setVideoCaption("");
    setVideoUrl("https://example.com/videos/promo-jualan.mp4");
    setVideoDuration("30");
    setVideoStatus("PUBLISHED");
  };

  const handleSaveVideo = async (e) => {
    e.preventDefault();
    if (!videoTitle.trim() || !videoUrl.trim()) return;
    try {
      const payload = {
        productId: videoProductId || null,
        title: videoTitle.trim(),
        caption: videoCaption.trim(),
        videoUrl: videoUrl.trim(),
        durationSeconds: Number(videoDuration) || 30,
        status: videoStatus,
      };
      if (editingVideoId) {
        await api.updateShortVideo(editingVideoId, payload);
        setVideoMsg({ type: "success", text: "Video penjualan berhasil diperbarui." });
      } else {
        await api.createShortVideo({
          sellerId: DEFAULT_SELLER_ID,
          ...payload,
        });
        setVideoMsg({ type: "success", text: "Video penjualan berhasil diupload." });
      }
      resetVideoForm();
      await loadData();
    } catch (err) {
      setVideoMsg({ type: "error", text: err.message });
    }
  };

  const handleEditVideo = (video) => {
    setEditingVideoId(video.id);
    setVideoTitle(video.title);
    setVideoCaption(video.caption || "");
    setVideoUrl(video.videoUrl);
    setVideoDuration(String(video.durationSeconds || 30));
    setVideoStatus(video.status);
    if (video.productId) setVideoProductId(video.productId);
  };

  const handleLikeVideo = async (videoId) => {
    try {
      await api.likeShortVideo(videoId);
      await loadData();
    } catch (err) {
      setVideoMsg({ type: "error", text: err.message });
    }
  };

  const handleDeleteVideo = async (id) => {
    try {
      await api.deleteShortVideo(id);
      if (editingVideoId === id) resetVideoForm();
      await loadData();
      setVideoMsg({ type: "success", text: "Video penjualan dihapus." });
    } catch (err) {
      setVideoMsg({ type: "error", text: err.message });
    }
  };

  return (
    <>
      {!isBackendOnline && (
        <div className="toco-offline-banner">
          Backend belum terhubung (`http://localhost:3000`). Jalankan `npm run dev` di folder
          `backend-marketplace` agar CRUD Live & Video tersimpan ke database.
        </div>
      )}

      {/* SESSION KHUSUS LIVE STREAMING (CRUD) */}
      <section id="live-session-section" className="toco-section">
        <div className="toco-section-header">
          <div>
            <div className="toco-eyebrow">SESSION 1 • LIVE STREAMING (CRUD)</div>
            <h2 className="toco-section-title">Kelola & Mulai Live Streaming Manual</h2>
            <p className="toco-section-sub">
              Buat sesi live sendiri, sematkan barang jualan, mulai atau akhiri siaran, serta edit/hapus sesi.
            </p>
          </div>
        </div>

        {liveMsg.text && (
          <div className={`studio-alert ${liveMsg.type === "error" ? "error" : "success"}`}>
            {liveMsg.text}
          </div>
        )}

        <div className="toco-crud-split">
          <form className="toco-ai-form" onSubmit={handleSaveLive}>
            <h3 className="toco-subblock-title">
              {editingLiveId ? "Edit Sesi Live" : "Buat Sesi Live Baru"}
            </h3>
            <label className="toco-field">
              <span>Judul Live Streaming</span>
              <input
                type="text"
                placeholder="Misal: Live Promo Kopi Sore"
                value={liveTitle}
                onChange={(e) => setLiveTitle(e.target.value)}
                required
              />
            </label>
            <label className="toco-field">
              <span>Deskripsi Singkat</span>
              <input
                type="text"
                placeholder="Info promo atau topik live..."
                value={liveDesc}
                onChange={(e) => setLiveDesc(e.target.value)}
              />
            </label>
            {!editingLiveId && (
              <label className="toco-field">
                <span>Sematkan (Pin) Barang Jualan</span>
                <select value={liveProductId} onChange={(e) => setLiveProductId(e.target.value)}>
                  <option value="">-- Tanpa produk --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({formatRupiah(p.price)})
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="toco-btn-row">
              <button type="submit" className="toco-btn-yellow">
                {editingLiveId ? "💾 Simpan Sesi Live" : "🔴 + Buat Sesi Live"}
              </button>
              {editingLiveId && (
                <button type="button" className="toco-btn-outline" onClick={resetLiveForm}>
                  Batal
                </button>
              )}
            </div>
          </form>

          <div>
            <h3 className="toco-subblock-title">Daftar Sesi Live ({liveSessions.length})</h3>
            <div className="toco-card-grid">
              {liveSessions.map((session) => {
                const pinned = session.products?.find((p) => p.isPinned)?.product || session.products?.[0]?.product;
                return (
                  <article key={session.id} className="toco-live-card">
                    <div className="toco-live-cover">
                      <span className={`toco-status-badge ${session.status.toLowerCase()}`}>
                        {session.status === "LIVE" ? "● LIVE" : session.status}
                      </span>
                      <span className="toco-viewer-badge">👁 {session.viewerCount}</span>
                      <div className="toco-live-play">▶</div>
                    </div>

                    <div className="toco-card-body">
                      <h4 className="toco-card-title">{session.title}</h4>
                      <p className="toco-card-meta">
                        Stream Key: <code>{session.streamKey}</code>
                      </p>
                      {pinned && (
                        <div className="toco-pinned-product">
                          <span>📌 {pinned.title}</span>
                          <strong>{formatRupiah(pinned.price)}</strong>
                        </div>
                      )}
                      <div className="toco-card-footer">
                        <button
                          type="button"
                          className={session.status === "LIVE" ? "toco-btn-outline" : "toco-btn-dark"}
                          onClick={() => handleToggleLiveStatus(session)}
                        >
                          {session.status === "LIVE" ? "Akhiri" : "Mulai Live"}
                        </button>
                        <div className="studio-actions">
                          <button type="button" onClick={() => handleEditLive(session)}>
                            Edit
                          </button>
                          <button type="button" className="danger" onClick={() => handleDeleteLive(session.id)}>
                            Hapus
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SESSION KHUSUS UPLOAD VIDEO PENJUALAN (CRUD) */}
      <section id="video-upload-section" className="toco-section">
        <div className="toco-section-header">
          <div>
            <div className="toco-eyebrow">SESSION 2 • UPLOAD VIDEO PENJUALAN (CRUD)</div>
            <h2 className="toco-section-title">Upload & Kelola Video Penjualan Manual</h2>
            <p className="toco-section-sub">
              Upload video pendek promosi, tautkan barang jualan, ubah status publish/draft, atau hapus video.
            </p>
          </div>
        </div>

        {videoMsg.text && (
          <div className={`studio-alert ${videoMsg.type === "error" ? "error" : "success"}`}>
            {videoMsg.text}
          </div>
        )}

        <div className="toco-crud-split">
          <form className="toco-ai-form" onSubmit={handleSaveVideo}>
            <h3 className="toco-subblock-title">
              {editingVideoId ? "Edit Video Penjualan" : "Upload Video Penjualan Baru"}
            </h3>
            <label className="toco-field">
              <span>Judul Video</span>
              <input
                type="text"
                placeholder="Misal: Review Kopi Gula Aren 30 Detik"
                value={videoTitle}
                onChange={(e) => setVideoTitle(e.target.value)}
                required
              />
            </label>
            <label className="toco-field">
              <span>URL Video</span>
              <input
                type="url"
                placeholder="https://example.com/video.mp4"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                required
              />
            </label>
            <div className="toco-field-row">
              <label className="toco-field">
                <span>Durasi (detik)</span>
                <input
                  type="number"
                  min={1}
                  max={300}
                  value={videoDuration}
                  onChange={(e) => setVideoDuration(e.target.value)}
                />
              </label>
              <label className="toco-field">
                <span>Status</span>
                <select value={videoStatus} onChange={(e) => setVideoStatus(e.target.value)}>
                  <option value="PUBLISHED">PUBLISHED</option>
                  <option value="DRAFT">DRAFT</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </select>
              </label>
            </div>
            <label className="toco-field">
              <span>Tautkan Barang Jualan</span>
              <select value={videoProductId} onChange={(e) => setVideoProductId(e.target.value)}>
                <option value="">-- Tanpa produk --</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({formatRupiah(p.price)})
                  </option>
                ))}
              </select>
            </label>
            <label className="toco-field">
              <span>Caption</span>
              <input
                type="text"
                placeholder="Caption promosi..."
                value={videoCaption}
                onChange={(e) => setVideoCaption(e.target.value)}
              />
            </label>
            <div className="toco-btn-row">
              <button type="submit" className="toco-btn-yellow">
                {editingVideoId ? "💾 Simpan Video" : "🎬 + Upload Video"}
              </button>
              {editingVideoId && (
                <button type="button" className="toco-btn-outline" onClick={resetVideoForm}>
                  Batal
                </button>
              )}
            </div>
          </form>

          <div>
            <h3 className="toco-subblock-title">Daftar Video Penjualan ({shortVideos.length})</h3>
            <div className="toco-card-grid">
              {shortVideos.map((video) => (
                <article key={video.id} className="toco-video-card">
                  <div className="toco-video-thumb">
                    <span className="toco-duration-badge">{video.durationSeconds || 30}s</span>
                    <span className="toco-video-icon">🎬</span>
                    <span className="toco-video-status">{video.status}</span>
                  </div>

                  <div className="toco-card-body">
                    <h4 className="toco-card-title">{video.title}</h4>
                    {video.caption && <p className="toco-card-desc">{video.caption}</p>}
                    {video.product && (
                      <div className="toco-pinned-product">
                        <span>🛍 {video.product.title}</span>
                        <strong>{formatRupiah(video.product.price)}</strong>
                      </div>
                    )}
                    <div className="toco-card-footer">
                      <button
                        type="button"
                        className="toco-btn-outline"
                        onClick={() => handleLikeVideo(video.id)}
                      >
                        ❤️ {video.likeCount}
                      </button>
                      <div className="studio-actions">
                        <button type="button" onClick={() => handleEditVideo(video)}>
                          Edit
                        </button>
                        <button type="button" className="danger" onClick={() => handleDeleteVideo(video.id)}>
                          Hapus
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
