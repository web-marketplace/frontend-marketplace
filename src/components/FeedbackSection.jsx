import { useEffect, useState } from "react";
import { api } from "../api/client";

const FEEDBACK_CATEGORIES = [
  "Saran Fitur",
  "UI / UX Tampilan",
  "Performa & Bug",
  "Layanan Seller / Pembeli",
  "Lainnya",
];

const STATUS_META = {
  NEW: { label: "🕒 Baru Masuk", className: "new" },
  REVIEWED: { label: "🔍 Sedang Ditinjau", className: "reviewed" },
  RESOLVED: { label: "✅ Selesai", className: "resolved" },
};

const ADMIN_TOKEN_STORAGE_KEY = "toco_admin_token";
const MY_FEEDBACK_IDS_KEY = "toco_my_feedback_ids";
const BUYER_FEEDBACK_STORE_KEY = "toco_buyer_feedbacks";

function saveBuyerFeedbackLocal(entry) {
  try {
    const raw = localStorage.getItem(BUYER_FEEDBACK_STORE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const safeList = Array.isArray(list) ? list : [];
    const next = [entry, ...safeList.filter((item) => item.id !== entry.id)].slice(0, 50);
    localStorage.setItem(BUYER_FEEDBACK_STORE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

function readMyFeedbackIds() {
  try {
    const raw = localStorage.getItem(MY_FEEDBACK_IDS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function FeedbackSection() {
  // User submission state
  const [senderName, setSenderName] = useState("");
  const [category, setCategory] = useState("Saran Fitur");
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [userNotice, setUserNotice] = useState({ type: "", text: "" });

  // User's own feedback status tracker
  const [myFeedbackIds, setMyFeedbackIds] = useState(readMyFeedbackIds);
  const [myFeedbackStatuses, setMyFeedbackStatuses] = useState([]);
  const [trackingLoading, setTrackingLoading] = useState(false);

  // Admin-only view state (Email + Password)
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminToken, setAdminToken] = useState(
    () => sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY) || ""
  );
  const [adminProfile, setAdminProfile] = useState(null);
  const [adminError, setAdminError] = useState("");
  const [adminLoading, setAdminLoading] = useState(false);
  const [feedbackList, setFeedbackList] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL");

  const loadMyFeedbackStatuses = async (ids = myFeedbackIds) => {
    if (!ids.length) {
      setMyFeedbackStatuses([]);
      return;
    }
    setTrackingLoading(true);
    try {
      const results = await Promise.all(
        ids.map((id) => api.getFeedbackStatus(id).catch(() => null))
      );
      setMyFeedbackStatuses(results.filter(Boolean));
    } finally {
      setTrackingLoading(false);
    }
  };

  useEffect(() => {
    loadMyFeedbackStatuses(myFeedbackIds);
  }, [myFeedbackIds.join(",")]);

  useEffect(() => {
    if (!adminToken) return;
    let cancelled = false;
    (async () => {
      try {
        const [{ admin }, items] = await Promise.all([
          api.getAdminMe(adminToken),
          api.getFeedbackAdmin(adminToken),
        ]);
        if (!cancelled) {
          setAdminProfile(admin);
          setFeedbackList(items);
        }
      } catch {
        if (!cancelled) {
          sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
          setAdminToken("");
          setAdminProfile(null);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [adminToken]);

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSubmitting(true);
    setUserNotice({ type: "", text: "" });
    try {
      const res = await api.submitFeedback({
        senderName: senderName.trim() || "Anonim",
        category,
        rating: Number(rating),
        message: message.trim(),
      });

      const nextIds = [res.id, ...myFeedbackIds.filter((id) => id !== res.id)].slice(0, 10);
      localStorage.setItem(MY_FEEDBACK_IDS_KEY, JSON.stringify(nextIds));
      setMyFeedbackIds(nextIds);

      saveBuyerFeedbackLocal({
        id: res.id,
        senderName: senderName.trim() || "Anonim",
        category,
        rating: Number(rating),
        message: message.trim(),
        status: "NEW",
        createdAt: new Date().toISOString(),
      });

      setUserNotice({
        type: "success",
        text: `${res.message} (Kode Saran: ${res.id})`,
      });
      setMessage("");
      setSenderName("");
      setRating(5);

      if (adminToken) {
        const latest = await api.getFeedbackAdmin(adminToken);
        setFeedbackList(latest);
      }
    } catch (err) {
      setUserNotice({ type: "error", text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    if (!adminEmail.trim() || !adminPassword) return;
    setAdminLoading(true);
    setAdminError("");
    try {
      const { token, admin } = await api.loginAdmin({
        email: adminEmail.trim(),
        password: adminPassword,
      });
      const items = await api.getFeedbackAdmin(token);
      sessionStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
      setAdminToken(token);
      setAdminProfile(admin);
      setFeedbackList(items);
      setAdminPassword("");
    } catch (err) {
      setAdminError(err.message || "Email atau password Admin salah.");
    } finally {
      setAdminLoading(false);
    }
  };

  const handleRefreshAdmin = async () => {
    if (!adminToken) return;
    setAdminLoading(true);
    try {
      const items = await api.getFeedbackAdmin(adminToken);
      setFeedbackList(items);
      setAdminError("");
      await loadMyFeedbackStatuses();
    } catch (err) {
      setAdminError(err.message);
    } finally {
      setAdminLoading(false);
    }
  };

  const handleUpdateStatus = async (id, status) => {
    try {
      await api.updateFeedbackStatusAdmin(id, status, adminToken);
      await handleRefreshAdmin();
    } catch (err) {
      setAdminError(err.message);
    }
  };

  const handleDeleteFeedback = async (id) => {
    try {
      await api.deleteFeedbackAdmin(id, adminToken);
      await handleRefreshAdmin();
    } catch (err) {
      setAdminError(err.message);
    }
  };

  const handleAdminLogout = () => {
    sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
    setAdminToken("");
    setAdminProfile(null);
    setFeedbackList([]);
    setAdminError("");
  };

  const visibleFeedback =
    statusFilter === "ALL"
      ? feedbackList
      : feedbackList.filter((item) => item.status === statusFilter);

  const renderStatusBadge = (status) => {
    const meta = STATUS_META[status] || STATUS_META.NEW;
    return <span className={`toco-fb-status ${meta.className}`}>{meta.label}</span>;
  };

  return (
    <section id="feedback-section" className="toco-section toco-feedback-shell">
      <div className="toco-section-header">
        <div>
          <div className="toco-eyebrow">SESSION KHUSUS • KOTAK SARAN &amp; FEEDBACK</div>
          <h2 className="toco-section-title">Kirim Saran untuk Toco Marketplace</h2>
          <p className="toco-section-sub">
            Masukkan saran atau masukanmu di bawah. Demi privasi, isi saran hanya dapat dilihat oleh Admin.
          </p>
        </div>

        <button
          type="button"
          className={showAdminPanel ? "toco-btn-dark" : "toco-btn-outline"}
          onClick={() => setShowAdminPanel((v) => !v)}
        >
          {showAdminPanel ? "🔒 Tutup Panel Admin" : "🛡️ Login Admin"}
        </button>
      </div>

      {/* FORM USER: KIRIM SARAN */}
      <form className="toco-ai-form toco-feedback-form" onSubmit={handleSubmitFeedback}>
        <div className="toco-field-row">
          <label className="toco-field">
            <span>Nama (Opsional)</span>
            <input
              type="text"
              placeholder="Kosongkan untuk Anonim"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
            />
          </label>
          <label className="toco-field">
            <span>Kategori Saran</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {FEEDBACK_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="toco-field">
          <span>Penilaian Pengalaman</span>
          <div className="toco-rating-row">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                type="button"
                key={star}
                className={`toco-star-btn ${rating >= star ? "active" : ""}`}
                onClick={() => setRating(star)}
              >
                ★ {star}
              </button>
            ))}
          </div>
        </label>

        <label className="toco-field">
          <span>Saran / Masukan Anda</span>
          <textarea
            rows={3}
            placeholder="Tulis saran fitur, kendala, atau masukan perbaikan (minimal 5 karakter)..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            minLength={5}
            required
          />
        </label>

        <button type="submit" className="toco-btn-yellow" disabled={submitting}>
          {submitting ? "Mengirim saran..." : "📩 Kirim Saran ke Admin"}
        </button>

        {userNotice.text && (
          <div className={`studio-alert ${userNotice.type === "error" ? "error" : "success"}`}>
            {userNotice.text}
          </div>
        )}
      </form>

      {/* STATUS SARAN SAYA (Hanya milik user di browser ini) */}
      {myFeedbackStatuses.length > 0 && (
        <div className="toco-my-feedback-box">
          <div className="toco-admin-toolbar" style={{ marginBottom: "8px" }}>
            <strong>📌 Status Saran Saya ({myFeedbackStatuses.length})</strong>
            <button
              type="button"
              className="toco-btn-outline"
              onClick={() => loadMyFeedbackStatuses()}
              disabled={trackingLoading}
            >
              {trackingLoading ? "Memuat..." : "↻ Cek Status Terbaru"}
            </button>
          </div>
          <div className="studio-list">
            {myFeedbackStatuses.map((item) => (
              <div key={item.id} className="studio-item-card" style={{ alignItems: "center" }}>
                <div>
                  <strong>{item.category}</strong>
                  <small className="muted">
                    Kode: <code>{item.id}</code> • Dikirim {new Date(item.createdAt).toLocaleString("id-ID")}
                  </small>
                </div>
                {renderStatusBadge(item.status)}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PANEL KHUSUS ADMIN */}
      {showAdminPanel && (
        <div className="toco-admin-box">
          {!adminToken ? (
            <form className="toco-admin-login" onSubmit={handleAdminLogin}>
              <div>
                <strong>🔐 Login Khusus Admin</strong>
                <p className="muted" style={{ fontSize: "12.5px", marginTop: "2px" }}>
                  Masuk dengan akun Admin yang terdaftar di tabel <code>Admin</code> untuk melihat dan mengubah status saran user.
                </p>
              </div>
              <div className="toco-admin-login-row">
                <input
                  type="email"
                  placeholder="Email Admin"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  required
                />
                <input
                  type="password"
                  placeholder="Password Admin"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  required
                />
                <button type="submit" className="toco-btn-dark" disabled={adminLoading}>
                  {adminLoading ? "Memverifikasi..." : "Masuk Admin"}
                </button>
              </div>
              {adminError && <div className="studio-alert error">{adminError}</div>}
            </form>
          ) : (
            <div>
              <div className="toco-admin-toolbar">
                <div>
                  <strong>
                    📋 Daftar Saran User (Admin: {adminProfile?.name || adminProfile?.email || "Aktif"})
                  </strong>
                  <small className="muted" style={{ display: "block" }}>
                    Total: {feedbackList.length} saran masuk
                  </small>
                </div>
                <div className="toco-btn-row">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    style={{ padding: "6px 10px", borderRadius: "8px", border: "1px solid #d1d5db", fontSize: "12.5px" }}
                  >
                    <option value="ALL">Semua Status</option>
                    <option value="NEW">🕒 Baru Masuk</option>
                    <option value="REVIEWED">🔍 Sedang Ditinjau</option>
                    <option value="RESOLVED">✅ Selesai</option>
                  </select>
                  <button type="button" className="toco-btn-outline" onClick={handleRefreshAdmin}>
                    ↻ Refresh
                  </button>
                  <button type="button" className="toco-btn-outline" onClick={handleAdminLogout}>
                    Keluar Admin
                  </button>
                </div>
              </div>

              {adminError && <div className="studio-alert error">{adminError}</div>}

              {visibleFeedback.length === 0 ? (
                <p className="muted" style={{ marginTop: "10px" }}>
                  Belum ada saran pada filter ini.
                </p>
              ) : (
                <div className="studio-list" style={{ marginTop: "12px" }}>
                  {visibleFeedback.map((fb) => (
                    <div key={fb.id} className="studio-item-card" style={{ flexDirection: "column", gap: "8px" }}>
                      <div style={{ width: "100%", display: "flex", justifyContent: "space-between", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                            <strong>
                              {fb.senderName} • {"★".repeat(fb.rating)} ({fb.category})
                            </strong>
                            {renderStatusBadge(fb.status)}
                          </div>
                          <small className="muted">
                            {new Date(fb.createdAt).toLocaleString("id-ID")}
                          </small>
                        </div>
                        <div className="studio-actions">
                          {fb.status !== "REVIEWED" && (
                            <button type="button" onClick={() => handleUpdateStatus(fb.id, "REVIEWED")}>
                              🔍 Sedang Ditinjau
                            </button>
                          )}
                          {fb.status !== "RESOLVED" && (
                            <button type="button" onClick={() => handleUpdateStatus(fb.id, "RESOLVED")}>
                              ✅ Selesai
                            </button>
                          )}
                          <button type="button" className="danger" onClick={() => handleDeleteFeedback(fb.id)}>
                            Hapus
                          </button>
                        </div>
                      </div>
                      <p style={{ fontSize: "13.5px", color: "#111827", margin: 0 }}>{fb.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
