import { useEffect, useState } from "react";

const formatRupiah = (num) => "Rp" + num.toLocaleString("id-ID");

const FLASH_SESSIONS = [
  { id: "07:30", timeLabel: "07:30", statusText: "Sedang Berjalan", isActive: true },
  { id: "12:00", timeLabel: "12:00", statusText: "Akan Datang", isActive: false },
  { id: "17:00", timeLabel: "17:00", statusText: "Akan Datang", isActive: false }
];

const FLASH_SUBCATEGORIES = ["All", "Kopi Komuter", "Bundle WFC", "Snack & Pastry"];

const FLASH_ITEMS = [
  {
    id: "tc-02",
    name: "Americano Cisauk — Flash Deal Pagi Komuter",
    subCategory: "Kopi Komuter",
    category: "Signature Coffee",
    price: 11000,
    originalPrice: 15000,
    discountPercent: "-27%",
    tagLabel: "Promo Kilat",
    badge: "Cepat Saji",
    thumbBg: "#ece7e2",
    thumbCode: "AMRC",
    soldText: "Terjual 84",
    desc: "Double shot espresso dingin untuk teman perjalanan pagi."
  },
  {
    id: "tc-05",
    name: "Paket WFC Hemat (Kopi Susu Gula Aren + Croissant)",
    subCategory: "Bundle WFC",
    category: "Paket Bundle",
    price: 22000,
    originalPrice: 32000,
    discountPercent: "-31%",
    tagLabel: "WFC Deal",
    badge: "Bundle WFC",
    thumbBg: "#fff3d1",
    thumbCode: "WFC1",
    soldText: "Terjual 112",
    desc: "Paket hemat untuk sesi kerja atau nongkrong di gerai."
  },
  {
    id: "tc-04",
    name: "Butter Croissant Hangat — Morning Treat",
    subCategory: "Snack & Pastry",
    category: "Snack",
    price: 10000,
    originalPrice: 14000,
    discountPercent: "-29%",
    tagLabel: "Stok Terbatas",
    badge: "Cocok WFC",
    thumbBg: "#fdf0dc",
    thumbCode: "CRSN",
    soldText: "Terjual 63",
    desc: "Croissant renyah hangat yang cocok dipadukan dengan kopi."
  },
  {
    id: "tc-01",
    name: "Kopi Susu Gula Aren — Signature Flash",
    subCategory: "Kopi Komuter",
    category: "Signature Coffee",
    price: 14000,
    originalPrice: 21000,
    discountPercent: "-33%",
    tagLabel: "Best Seller",
    badge: "Best Seller",
    thumbBg: "#f3e5d8",
    thumbCode: "AREN",
    soldText: "Terjual 156",
    desc: "Espresso house blend, susu segar, dan gula aren organik."
  }
];

export default function FlashSaleSection({ outlet, onSelectFlashItem, onBackToAll }) {
  const [selectedSession, setSelectedSession] = useState("07:30");
  const [selectedSubCat, setSelectedSubCat] = useState("All");
  const [secondsLeft, setSecondsLeft] = useState(2 * 3600 + 18 * 60 + 45);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 2 * 3600 + 18 * 60 + 45));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const hours = String(Math.floor(secondsLeft / 3600)).padStart(2, "0");
  const mins = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const visibleItems = FLASH_ITEMS.filter(
    (item) => selectedSubCat === "All" || item.subCategory === selectedSubCat
  );

  return (
    <section id="flash-sale-section" className="flash-shell">
      {/* Header Flash Sale & Countdown seperti gambar 2 */}
      <div className="flash-top-banner">
        <div className="flash-title-group">
          <span className="flash-brand-label">⚡ FLASH SALE</span>
          <span className="flash-ends-label">BERAKHIR DALAM</span>
          <div className="flash-countdown">
            <span>{hours}</span>
            <span>{mins}</span>
            <span>{secs}</span>
          </div>
        </div>

        {onBackToAll && (
          <button type="button" className="flash-back-btn" onClick={onBackToAll}>
            Semua Menu
          </button>
        )}
      </div>

      {/* Tab Sesi Waktu (Sedang Berjalan / Akan Datang) */}
      <div className="flash-sessions-grid">
        {FLASH_SESSIONS.map((sess) => {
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

      {/* Filter Sub-Kategori */}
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

      {/* Grid Kartu Produk Flash Sale */}
      <div className="flash-grid">
        {visibleItems.map((item) => (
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
                  onClick={() => onSelectFlashItem(item)}
                >
                  Beli
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}