import { useEffect, useState } from "react";
import { api } from "../api/client";

const BUYER_FEEDBACK_STORE_KEY = "toco_buyer_feedbacks";
const ADMIN_TOKEN_STORAGE_KEY = "toco_admin_token";

const STATUS_META = {
  NEW: { label: "Baru Masuk", className: "new" },
  REVIEWED: { label: "Sedang Ditinjau", className: "reviewed" },
  RESOLVED: { label: "Selesai", className: "resolved" },
};

function readLocalBuyerFeedbacks() {
  try {
    const raw = localStorage.getItem(BUYER_FEEDBACK_STORE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function SellerFeedbackSection() {
  const [feedbacks, setFeedbacks] = useState(readLocalBuyerFeedbacks);
  const [categoryFilter, setCategoryFilter] = useState("Semua");
  const [loading, setLoading] = useState(false);

  const loadBuyerFeedbacks = async () => {
    setLoading(true);
    try {
      const localItems = readLocalBuyerFeedbacks();
      const adminToken = sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY) || "";
      let serverItems = [];

      if (adminToken) {
        try {
          serverItems = await api.getFeedbackAdmin(adminToken);
        } catch {
          serverItems = [];
        }
      }

      // Sinkronkan status terbaru untuk item lokal dari endpoint status publik
      const enrichedLocal = await Promise.all(
        localItems.map(async (item) => {
          try {
            const latest = await api.getFeedbackStatus(item.id);
            return latest ? { ...item, status: latest.status || item.status } : item;
          } catch {
            return item;
          }
        })
      );

      // Gabungkan tanpa duplikat ID
      const mergedMap = new Map();
      for (const item of [...serverItems, ...enrichedLocal]) {
        if (item?.id && !mergedMap.has(item.id)) {
          mergedMap.set(item.id, item);
        }
      }

      const merged = Array.from(mergedMap.values()).sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
      setFeedbacks(merged);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBuyerFeedbacks();
    const onStorage = (e) => {
      if (e.key === BUYER_FEEDBACK_STORE_KEY) {
        loadBuyerFeedbacks();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const categories = ["Semua", ...Array.from(new Set(feedbacks.map((f) => f.category).filter(Boolean)))];
  const visibleFeedbacks =
    categoryFilter === "Semua"
      ? feedbacks
      : feedbacks.filter((item) => item.category === categoryFilter);

  return (
    <section className="toco-section seller-feedback-section">
      <div className="toco-section-header">
        <div>
          <div className="toco-eyebrow">SELLER STUDIO • SARAN &amp; MASUKAN BUYER</div>
          <h2 className="toco-section-title">Saran &amp; Feedback dari Buyer</h2>
          <p className="toco-section-sub">
            Pantau masukan, kritik, dan penilaian yang dikirimkan oleh buyer untuk meningkatkan kualitas toko Anda.
          </p>
        </div>

        <button type="button" className="toco-btn-outline" onClick={loadBuyerFeedbacks} disabled={loading}>
          {loading ? "Memuat..." : "Muat Ulang"}
        </button>
      </div>

      <div className="seller-feedback-toolbar">
        <div className="seller-feedback-filters">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`seller-filter-pill ${categoryFilter === cat ? "active" : ""}`}
              onClick={() => setCategoryFilter(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
        <span className="catalog-count-pill">{visibleFeedbacks.length} Masukan Buyer</span>
      </div>

      {visibleFeedbacks.length === 0 ? (
        <div className="empty-state">
          <p>Belum ada saran atau masukan dari buyer yang tercatat.</p>
          <small>Saran yang dikirim buyer melalui menu Saran &amp; Feedback akan muncul otomatis di sini.</small>
        </div>
      ) : (
        <div className="seller-feedback-list">
          {visibleFeedbacks.map((item) => {
            const statusMeta = STATUS_META[item.status] || STATUS_META.NEW;
            const stars = "★".repeat(Math.max(1, Math.min(5, Number(item.rating) || 5)));
            return (
              <article key={item.id} className="seller-feedback-card">
                <div className="seller-feedback-card-top">
                  <div>
                    <strong>{item.senderName || "Anonim"}</strong>
                    <span className="seller-feedback-cat">{item.category || "Umum"}</span>
                  </div>
                  <div className="seller-feedback-meta">
                    <span className="seller-feedback-stars" aria-label={`Rating ${item.rating || 5} dari 5`}>
                      {stars}
                    </span>
                    <span className={`toco-fb-status ${statusMeta.className}`}>{statusMeta.label}</span>
                  </div>
                </div>
                <p className="seller-feedback-msg">{item.message}</p>
                <div className="seller-feedback-foot">
                  <span>Kode: {item.id}</span>
                  {item.createdAt && (
                    <span>
                      {new Date(item.createdAt).toLocaleString("id-ID", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
