import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useLang } from "../i18n/translations";

const formatRupiah = (num) => "Rp" + num.toLocaleString("id-ID");

const FALLBACK_SESSIONS = [
  { id: "07:30", timeLabel: "07:30", statusText: "Sedang Berjalan", isActive: true },
  { id: "12:00", timeLabel: "12:00", statusText: "Akan Datang", isActive: false },
  { id: "17:00", timeLabel: "17:00", statusText: "Akan Datang", isActive: false },
];

const FLASH_SUBCATEGORIES = ["All", "Signature Coffee", "Non-Coffee", "Snack", "Paket Bundle"];

const FALLBACK_ITEMS = [
  {
    id: "tc-02",
    name: "Americano Cisauk — Flash Deal Pagi Komuter",
    subCategory: "Signature Coffee",
    category: "Signature Coffee",
    price: 11000,
    originalPrice: 15000,
    discountPercent: "-27%",
    tagLabel: "Promo Kilat",
    thumbBg: "#ece7e2",
    thumbCode: "AMRC",
    soldText: "Terjual 84",
    desc: "Double shot espresso dingin untuk teman perjalanan pagi.",
  },
];

const THUMB_META = {
  "tc-01": { bg: "#f3e5d8", code: "AREN" },
  "tc-02": { bg: "#ece7e2", code: "AMRC" },
  "tc-03": { bg: "#e3f2e6", code: "MTCH" },
  "tc-04": { bg: "#fdf0dc", code: "CRSN" },
  "tc-05": { bg: "#fff3d1", code: "WFC1" },
  "tc-06": { bg: "#fce8e6", code: "DUO" },
};

function mapCampaignToUiItems(campaign) {
  if (!campaign?.items?.length) return [];
  return campaign.items.map((item) => {
    const normalPrice = item.product?.price ?? item.promoPrice;
    const pct =
      normalPrice > item.promoPrice
        ? `-${Math.round(((normalPrice - item.promoPrice) / normalPrice) * 100)}%`
        : "PROMO";
    const thumb = THUMB_META[item.productId] || { bg: "#fff3d1", code: "SALE" };
    return {
      id: item.productId,
      flashSaleId: campaign.id,
      flashSaleItemId: item.id,
      name: item.product?.title || item.productId,
      subCategory: item.product?.category || "Signature Coffee",
      category: item.product?.category || "Signature Coffee",
      price: item.promoPrice,
      originalPrice: normalPrice,
      discountPercent: pct,
      tagLabel: campaign.status === "ACTIVE" ? "Promo Kilat" : campaign.status,
      thumbBg: thumb.bg,
      thumbCode: thumb.code,
      soldText: `Terjual ${item.soldCount}/${item.quota}`,
      desc: item.product?.description || "",
    };
  });
}

export default function FlashSaleSection({ outlet, onSelectFlashItem, onBackToAll, refreshKey = 0 }) {
  const { t } = useLang();
  const [campaigns, setCampaigns] = useState([]);
  const [selectedSession, setSelectedSession] = useState("07:30");
  const [selectedSubCat, setSelectedSubCat] = useState("All");
  const [secondsLeft, setSecondsLeft] = useState(2 * 3600 + 18 * 60 + 45);
  const [isUsingBackend, setIsUsingBackend] = useState(false);

  const loadFlashSales = async () => {
    try {
      const data = await api.getFlashSales();
      if (Array.isArray(data) && data.length > 0) {
        setCampaigns(data);
        setSelectedSession((prev) =>
          data.some((c) => c.id === prev) ? prev : data[0].id
        );
        setIsUsingBackend(true);
      } else {
        setCampaigns([]);
        setIsUsingBackend(false);
      }
    } catch {
      setIsUsingBackend(false);
    }
  };

  useEffect(() => {
    loadFlashSales();
  }, [refreshKey]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 2 * 3600 + 18 * 60 + 45));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const hours = String(Math.floor(secondsLeft / 3600)).padStart(2, "0");
  const mins = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const activeCampaign = campaigns.find((c) => c.id === selectedSession) || campaigns[0];
  const sessionTabs =
    campaigns.length > 0
      ? campaigns.map((c) => ({
          id: c.id,
          timeLabel: c.title,
          statusText: c.status === "ACTIVE" ? "Sedang Berjalan" : c.status,
        }))
      : FALLBACK_SESSIONS;

  const rawItems = isUsingBackend
    ? mapCampaignToUiItems(activeCampaign)
    : FALLBACK_ITEMS;

  const visibleItems = rawItems.filter(
    (item) => selectedSubCat === "All" || item.subCategory === selectedSubCat
  );

  const handleBuyFlashItem = async (item) => {
    if (item.flashSaleId && item.flashSaleItemId) {
      try {
        await api.claimFlashSaleItem(item.flashSaleId, item.flashSaleItemId, 1);
        await loadFlashSales();
      } catch (err) {
        console.warn("Claim flash sale warning:", err.message);
      }
    }
    onSelectFlashItem(item);
  };

  return (
    <section id="flash-sale-section" className="flash-shell">
      <div className="flash-top-banner">
        <div className="flash-title-group">
          <span className="flash-brand-label">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
            FLASH SALE
          </span>
          <span className="flash-ends-label">
            {isUsingBackend ? "LIVE" : "PROMO"} • {t("fsEndsIn")}
          </span>
          <div className="flash-countdown">
            <span>{hours}</span>
            <span>{mins}</span>
            <span>{secs}</span>
          </div>
        </div>

        {onBackToAll && (
          <button type="button" className="flash-back-btn" onClick={onBackToAll}>
            {t("fsAllMenu")}
          </button>
        )}
      </div>

      <div className="flash-sessions-grid">
        {sessionTabs.map((sess) => {
          const isCurrent = selectedSession === sess.id;
          return (
            <button
              type="button"
              key={sess.id}
              className={`flash-session-btn ${isCurrent ? "active" : ""}`}
              onClick={() => setSelectedSession(sess.id)}
            >
              <strong>{sess.timeLabel}</strong>
              <span>{sess.statusText}</span>
            </button>
          );
        })}
      </div>

      <div className="flash-subcat-bar">
        {FLASH_SUBCATEGORIES.map((sub) => (
          <button
            type="button"
            key={sub}
            className={`flash-subcat-item ${selectedSubCat === sub ? "active" : ""}`}
            onClick={() => setSelectedSubCat(sub)}
          >
            {sub}
          </button>
        ))}
      </div>

      <div className="flash-grid">
        {visibleItems.length === 0 ? (
          <div className="flash-empty">
            Belum ada produk promo untuk kategori <strong>{selectedSubCat}</strong>.
          </div>
        ) : (
          visibleItems.map((item) => (
            <article key={`${selectedSession}-${item.id}`} className="flash-card">
            <div className="flash-thumb" style={{ backgroundColor: item.thumbBg }}>
              <span className="flash-corner-tag">{item.tagLabel}</span>
              <span className="flash-thumb-code">{item.thumbCode}</span>
              <span className="flash-outlet-badge">{outlet.name}</span>
            </div>

            <div className="flash-card-body">
              <h3 className="flash-item-name">{item.name}</h3>

              <div className="flash-price-meta">
                <span className="flash-strike">{formatRupiah(item.originalPrice)}</span>
                <span className="flash-pct-badge">{item.discountPercent}</span>
              </div>

              <div className="flash-buy-row">
                <div>
                  <strong className="flash-final-price">{formatRupiah(item.price)}</strong>
                  <small className="flash-sold-label">{item.soldText}</small>
                </div>

                <button
                  type="button"
                  className="flash-buy-btn"
                  onClick={() => handleBuyFlashItem(item)}
                >
                  {t("fsBuy")}
                </button>
              </div>
            </div>
          </article>
          ))
        )}
      </div>
    </section>
  );
}
