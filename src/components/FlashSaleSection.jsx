import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useLang } from "../i18n/translations";

const formatRupiah = (num) => "Rp" + num.toLocaleString("id-ID");

function mapCampaignToUiItems(campaign) {
  if (!campaign?.items?.length) return [];
  return campaign.items.map((item) => {
    const normalPrice = item.product?.price ?? item.promoPrice;
    const pct =
      normalPrice > item.promoPrice
        ? `-${Math.round(((normalPrice - item.promoPrice) / normalPrice) * 100)}%`
        : "PROMO";
    const thumb = { bg: "#fff3d1", code: (item.product?.title || "SALE").slice(0, 4).toUpperCase() };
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
  const [selectedSession, setSelectedSession] = useState("");
  const [selectedSubCat, setSelectedSubCat] = useState("All");
  const [now, setNow] = useState(() => Date.now());

  const loadFlashSales = async () => {
    try {
      const data = await api.getFlashSales();
      if (Array.isArray(data) && data.length > 0) {
        setCampaigns(data);
        setSelectedSession((prev) => data.some((c) => c.id === prev) ? prev : "");
      } else {
        setCampaigns([]);
      }
    } catch {
      setCampaigns([]);
    }
  };

  useEffect(() => {
    loadFlashSales();
  }, [refreshKey]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const currentCampaign = campaigns.find((campaign) => {
    const start = new Date(campaign.startAt).getTime();
    const end = new Date(campaign.endAt).getTime();
    return campaign.status === "ACTIVE" && start <= now && end > now;
  });
  const nextCampaign = campaigns
    .filter((campaign) => new Date(campaign.startAt).getTime() > now)
    .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime())[0];
  const activeCampaign = campaigns.find((campaign) => campaign.id === selectedSession)
    || currentCampaign
    || nextCampaign
    || campaigns[0];
  const countdownTarget = activeCampaign
    ? new Date(new Date(activeCampaign.startAt).getTime() > now ? activeCampaign.startAt : activeCampaign.endAt).getTime()
    : now;
  const secondsLeft = Math.max(0, Math.floor((countdownTarget - now) / 1000));
  const hours = String(Math.floor(secondsLeft / 3600)).padStart(2, "0");
  const mins = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const sessionTabs = campaigns.map((campaign) => {
    const start = new Date(campaign.startAt).getTime();
    const end = new Date(campaign.endAt).getTime();
    const statusText = end <= now
      ? "Berakhir"
      : start > now
        ? `Mulai ${new Date(start).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })} WIB`
        : campaign.status === "ACTIVE" ? "Sedang Berjalan" : campaign.status;
    return { id: campaign.id, timeLabel: campaign.title, statusText };
  });

  const rawItems = mapCampaignToUiItems(activeCampaign);
  const flashSubcategories = [
    "All",
    ...new Set(rawItems.map((item) => item.subCategory).filter(Boolean)),
  ];
  useEffect(() => {
    if (!flashSubcategories.includes(selectedSubCat)) setSelectedSubCat("All");
  }, [selectedSubCat, activeCampaign?.id]);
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
            {activeCampaign && new Date(activeCampaign.startAt).getTime() > now ? "MULAI DALAM" : t("fsEndsIn")}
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
          const isCurrent = (selectedSession || activeCampaign?.id) === sess.id;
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
        {flashSubcategories.map((sub) => (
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
