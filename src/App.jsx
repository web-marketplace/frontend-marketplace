import { useEffect, useState } from "react";
import { OUTLETS, CATEGORY_CARDS, MENU_ITEMS } from "./data/menuData";
import FlashSaleSection from "./components/FlashSaleSection";
import AnalyticsPanel from "./components/AnalyticsPanel";
import SellerStudioModal from "./components/SellerStudioModal";
import LiveVideoSection from "./components/LiveVideoSection";
import AiConsultationSection from "./components/AiConsultationSection";
import ProductFlashSaleManager from "./components/ProductFlashSaleManager";
import ShortPage from "./components/ShortPage";
import "./App.css";

const formatRupiah = (num) => "Rp" + num.toLocaleString("id-ID");

const VALID_PAGES = ["home", "products", "live-video", "short"];

function getPageFromHash() {
  const hash = window.location.hash.replace(/^#\/?/, "");
  return VALID_PAGES.includes(hash) ? hash : "home";
}

export default function App() {
  // Navigasi Multi-Page & Drawer
  const [activePage, setActivePage] = useState(getPageFromHash);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAiChatOpen, setIsAiChatOpen] = useState(false);
  const [isStudioOpen, setIsStudioOpen] = useState(false);
  const [studioTab, setStudioTab] = useState("live");
  const [flashSaleRefreshKey, setFlashSaleRefreshKey] = useState(0);
  const [liveVideoRefreshKey, setLiveVideoRefreshKey] = useState(0);
  const [productsRefreshKey, setProductsRefreshKey] = useState(0);
  const [showFlashSale, setShowFlashSale] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [activeNavInfo, setActiveNavInfo] = useState(null);

  // State Mode Skenario (takeaway = Skenario 1, wfc = Skenario 2)
  const [serviceMode, setServiceMode] = useState("takeaway");
  const [selectedOutlet, setSelectedOutlet] = useState(OUTLETS[0].id);
  const [activeCategory, setActiveCategory] = useState("Semua");

  // State Modal Kustomisasi Item
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [customSize, setCustomSize] = useState("Regular");
  const [customIce, setCustomIce] = useState("Less Ice");
  const [customSugar, setCustomSugar] = useState("Normal Sweet");
  const [itemNote, setItemNote] = useState("");

  // State Keranjang & Riwayat Transaksi Skenario 1 / Skenario 2
  const [cart, setCart] = useState([]);
  const [orderHistory, setOrderHistory] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Detail Khusus Skenario 1 (Take Away)
  const [pickupTime, setPickupTime] = useState("Sekarang (~8 menit)");

  // Detail Khusus Skenario 2 (Nongkrong / WFC)
  const [tableNumber, setTableNumber] = useState("Meja 04 (Bar Window - Colokan)");
  const [wfcNeeds, setWfcNeeds] = useState(["Dekat Stopkontak", "Wi-Fi Kencang"]);

  // Payment & Tracking Status
  const [paymentMethod, setPaymentMethod] = useState("QRIS");
  const [activeOrder, setActiveOrder] = useState(null);

  useEffect(() => {
    const onHashChange = () => setActivePage(getPageFromHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const navigateTo = (page) => {
    const target = VALID_PAGES.includes(page) ? page : "home";
    setActiveOrder(null);
    setActivePage(target);
    window.location.hash = `#/${target}`;
    setIsMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToSection = (sectionId) => {
    const scrollNow = () => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
    };

    if (activePage !== "home") {
      setActiveOrder(null);
      setActivePage("home");
      window.location.hash = "#/home";
      setIsMenuOpen(false);
      setTimeout(scrollNow, 60);
      return;
    }

    setIsMenuOpen(false);
    scrollNow();
  };

  const openStudio = (tab = "live") => {
    setStudioTab(tab);
    setIsStudioOpen(true);
  };

  const currentOutletObj = OUTLETS.find((o) => o.id === selectedOutlet) || OUTLETS[0];
  const quickKeywords = ["Gula Aren", "Paket WFC", "Croissant", "Americano"];

  const filteredMenu = MENU_ITEMS.filter((item) => {
    const matchCategory = activeCategory === "Semua" || item.category === activeCategory;
    const keyword = searchQuery.trim().toLowerCase();
    const matchSearch =
      !keyword ||
      item.name.toLowerCase().includes(keyword) ||
      item.desc.toLowerCase().includes(keyword) ||
      item.category.toLowerCase().includes(keyword);
    return matchCategory && matchSearch;
  });

  const openCustomModal = (product) => {
    setSelectedProduct(product);
    setCustomSize("Regular");
    setCustomIce("Less Ice");
    setCustomSugar("Normal Sweet");
    setItemNote("");
  };

  const handleAddToCart = () => {
    if (!selectedProduct) return;
    const extraPrice = customSize === "Large" ? 4000 : 0;
    const isDrink =
      selectedProduct.category === "Signature Coffee" ||
      selectedProduct.category === "Non-Coffee" ||
      selectedProduct.category === "Paket Bundle";

    const newItem = {
      uid: Date.now(),
      id: selectedProduct.id,
      name: selectedProduct.name,
      unitPrice: selectedProduct.price + extraPrice,
      originalUnitPrice: selectedProduct.originalPrice
        ? selectedProduct.originalPrice + extraPrice
        : selectedProduct.price + extraPrice,
      qty: 1,
      options: isDrink ? `${customSize}, ${customIce}, ${customSugar}` : "Porsi Standar",
      note: itemNote.trim(),
    };

    setCart((prev) => [...prev, newItem]);
    setSelectedProduct(null);
  };

  const updateQty = (uid, delta) => {
    setCart((prev) =>
      prev
        .map((item) => (item.uid === uid ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const toggleWfcNeed = (need) => {
    setWfcNeeds((prev) => (prev.includes(need) ? prev.filter((n) => n !== need) : [...prev, need]));
  };

  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalPrice = cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);

  const handleCheckout = () => {
    if (cart.length === 0) return;

    const grossTotal = cart.reduce((sum, item) => {
      const base = item.originalUnitPrice || item.unitPrice;
      return sum + base * item.qty;
    }, 0);
    const discountAmount = Math.max(0, grossTotal - totalPrice);

    const orderSummary = {
      code: serviceMode === "takeaway" ? "#TC-042" : "#WFC-019",
      mode: serviceMode,
      outletId: currentOutletObj.id,
      outletName: currentOutletObj.name,
      outletArea: currentOutletObj.area,
      items: [...cart],
      grossTotal,
      discountAmount,
      total: totalPrice,
      payment: paymentMethod,
      detailInfo:
        serviceMode === "takeaway"
          ? `Ambil: ${pickupTime}`
          : `${tableNumber} • ${wfcNeeds.length > 0 ? wfcNeeds.join(", ") : "Area Reguler"}`,
    };

    setActiveOrder(orderSummary);
    setOrderHistory((prev) => [orderSummary, ...prev]);
    setCart([]);
    setIsCartOpen(false);
  };

  const renderDrawer = () =>
    isMenuOpen && (
      <div className="drawer-backdrop" onClick={() => setIsMenuOpen(false)}>
        <aside className="drawer-panel" onClick={(e) => e.stopPropagation()}>
          <div className="drawer-header">
            <strong>Navigasi tocoffee</strong>
            <button type="button" className="btn-close" aria-label="Tutup menu" onClick={() => setIsMenuOpen(false)}>
              ×
            </button>
          </div>

          <div className="drawer-section">
            <button
              type="button"
              className={`drawer-item ${activePage === "home" ? "active" : ""}`}
              onClick={() => navigateTo("home")}
            >
              🏠 Beranda & Belanja
            </button>
            <button
              type="button"
              className={`drawer-item ${activePage === "products" ? "active" : ""}`}
              onClick={() => navigateTo("products")}
            >
              🛍️ Barang & Flash Sale
            </button>
            <button
              type="button"
              className={`drawer-item ${activePage === "live-video" ? "active" : ""}`}
              onClick={() => navigateTo("live-video")}
            >
              📹 Live & Upload Video
            </button>
            <button
              type="button"
              className={`drawer-item ${activePage === "short" ? "active" : ""}`}
              onClick={() => navigateTo("short")}
            >
              📱 Short Video & Live
            </button>
            <button
              type="button"
              className="drawer-item drawer-flash-btn"
              onClick={() => {
                openStudio("live");
                setIsMenuOpen(false);
              }}
            >
              🛠️ Seller Studio (Modal Cepat)
            </button>
            <button
              type="button"
              className="drawer-item drawer-flash-btn"
              onClick={() => {
                navigateTo("home");
                setShowFlashSale(true);
              }}
            >
              ⚡ Flash Sale
            </button>
            <button
              type="button"
              className="drawer-item"
              onClick={() => {
                navigateTo("home");
                setServiceMode("takeaway");
              }}
            >
              Mode: Take Away Cepat
            </button>
            <button
              type="button"
              className="drawer-item"
              onClick={() => {
                navigateTo("home");
                setServiceMode("wfc");
              }}
            >
              Mode: Nongkrong / WFC
            </button>
            <button
              type="button"
              className="drawer-item"
              onClick={() => {
                navigateTo("home");
                setActiveCategory("Paket Bundle");
              }}
            >
              Paket Bundle Hemat
            </button>
          </div>

          <div className="drawer-section">
            <button
              type="button"
              className="drawer-item"
              onClick={() => {
                setActiveNavInfo("account");
                setIsMenuOpen(false);
              }}
            >
              Akun User (Profil & Poin)
            </button>
            <button
              type="button"
              className="drawer-item"
              onClick={() => {
                setActiveNavInfo("history");
                setIsMenuOpen(false);
              }}
            >
              Riwayat Pesanan ({orderHistory.length})
            </button>
          </div>

          <div className="drawer-section">
            <button
              type="button"
              className="drawer-item"
              onClick={() => {
                setActiveNavInfo("facilities");
                setIsMenuOpen(false);
              }}
            >
              Info Outlet & Fasilitas WFC
            </button>
            <button
              type="button"
              className="drawer-item"
              onClick={() => {
                setActiveNavInfo("help");
                setIsMenuOpen(false);
              }}
            >
              Bantuan
            </button>
          </div>
        </aside>
      </div>
    );

  // Halaman Pelacakan Pesanan (Step Akhir Skenario 1 & 2)
  if (activeOrder) {
    return (
      <div className="app-shell">
        <header className="top-bar">
          <div className="top-bar-inner">
            <div className="top-bar-row">
              <div className="header-left">
                <button type="button" className="hamburger-btn" aria-label="Buka menu navigasi" onClick={() => setIsMenuOpen(true)}>
                  ☰
                </button>
                <div className="brand">
                  <div className="brand-logo-row">
                    <span className="brand-dot" />
                    <span className="brand-title">tocoffee</span>
                  </div>
                  <span className="brand-sub">BSD & Cisauk • Status Pesanan</span>
                </div>
              </div>

              <button type="button" className="btn-outline" onClick={() => setActiveOrder(null)}>
                Pesan Lagi
              </button>
            </div>
          </div>
        </header>

        <div className="page-container">
          <main className="tracking-container">
            <div className="tracking-card">
              <span className="mode-pill">
                {activeOrder.mode === "takeaway" ? "Skenario 1: Take Away Cepat" : "Skenario 2: Nongkrong / WFC"}
              </span>
              <p className="outlet-label">
                {activeOrder.outletName} • {activeOrder.outletArea}
              </p>
              <h1 className="order-code">{activeOrder.code}</h1>
              <p className="detail-highlight">{activeOrder.detailInfo}</p>

              <div className="stepper">
                <div className="step done">
                  <div className="step-dot">1</div>
                  <div>
                    <strong>Pesanan Diterima</strong>
                    <p>Pembayaran {activeOrder.payment} terkonfirmasi</p>
                  </div>
                </div>
                <div className="step active">
                  <div className="step-dot">2</div>
                  <div>
                    <strong>Sedang Disiapkan Barista</strong>
                    <p>Estimasi selesai dalam {currentOutletObj.estWait}</p>
                  </div>
                </div>
                <div className="step">
                  <div className="step-dot">3</div>
                  <div>
                    <strong>{activeOrder.mode === "takeaway" ? "Siap Diambil di Konter" : "Diantar ke Meja Anda"}</strong>
                    <p>
                      {activeOrder.mode === "takeaway"
                        ? "Tunjukkan kode di atas tanpa perlu antre"
                        : "Selamat bekerja atau bersantai di tocoffee"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="order-receipt">
                <h3>Ringkasan Item</h3>
                {activeOrder.items.map((item) => (
                  <div key={item.uid} className="receipt-row">
                    <div>
                      <span>
                        {item.qty}x {item.name}
                      </span>
                      <small>{item.options}</small>
                    </div>
                    <span>{formatRupiah(item.unitPrice * item.qty)}</span>
                  </div>
                ))}
                <div className="receipt-total">
                  <span>Total Bayar</span>
                  <strong>{formatRupiah(activeOrder.total)}</strong>
                </div>
              </div>
            </div>
          </main>
        </div>

        {renderDrawer()}
      </div>
    );
  }

  return (
    <div className="app-shell">
      {/* Header Penuh Ujung ke Ujung Atas */}
      <header className="top-bar">
        <div className="top-bar-inner">
          <div className="top-bar-row">
            <div className="header-left">
              <button type="button" className="hamburger-btn" aria-label="Buka menu navigasi" onClick={() => setIsMenuOpen(true)}>
                ☰
              </button>
              <div className="brand">
                <div className="brand-logo-row">
                  <span className="toco-brand-badge">toco</span>
                  <span className="brand-title">tocoffee</span>
                </div>
                <span className="brand-sub">Marketplace & Seller Hub • 0% Admin</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <button
                type="button"
                className={`ai-nav-logo-btn ${isAiChatOpen ? "active" : ""}`}
                aria-label="Buka Chat AI Seller"
                aria-expanded={isAiChatOpen}
                onClick={() => setIsAiChatOpen((prev) => !prev)}
              >
                <span className="ai-logo-mark" aria-hidden="true">
                  AI
                </span>
              </button>
              <button type="button" className="studio-launch-btn" onClick={() => openStudio("live")}>
                Seller Studio
              </button>
              <select className="outlet-select" value={selectedOutlet} onChange={(e) => setSelectedOutlet(e.target.value)}>
                {OUTLETS.map((outlet) => (
                  <option key={outlet.id} value={outlet.id}>
                    {outlet.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="search-wrapper">
            <div className="search-box">
              <input
                type="text"
                className="search-input"
                placeholder="Kamu lagi cari kopi atau camilan apa di tocoffee?"
                value={searchQuery}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setTimeout(() => setIsSearchFocused(false), 180)}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery ? (
                <button type="button" className="search-action-btn" onClick={() => setSearchQuery("")}>
                  Hapus
                </button>
              ) : (
                <span className="search-tag">Cari</span>
              )}
            </div>

            {isSearchFocused && !searchQuery && (
              <div className="search-suggestions">
                <span className="suggestion-title">Pencarian Populer:</span>
                <div className="suggestion-chips">
                  {quickKeywords.map((kw) => (
                    <button type="button" key={kw} className="suggestion-chip" onMouseDown={() => setSearchQuery(kw)}>
                      {kw}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <nav className="toco-quick-nav" aria-label="Fitur Utama">
            <button type="button" className={activePage === "home" ? "active" : ""} onClick={() => navigateTo("home")}>
              🏠 Beranda
            </button>
            <button type="button" className={activePage === "products" ? "active" : ""} onClick={() => navigateTo("products")}>
              🛍️ Barang & Flash Sale
            </button>
            <button type="button" className={activePage === "live-video" ? "active" : ""} onClick={() => navigateTo("live-video")}>
              📹 Live & Upload Video
            </button>
            <button type="button" className={activePage === "short" ? "active" : ""} onClick={() => navigateTo("short")}>
              📱 Short
            </button>
            <button type="button" className="highlight" onClick={() => openStudio("live")}>
              + Seller Studio
            </button>
          </nav>
        </div>
      </header>

      {/* Konten Utama per Page di Bawah Navbar */}
      <div className="page-container">
        {activePage !== "home" && (
          <div className="toco-page-bar">
            <button type="button" className="toco-btn-outline" onClick={() => navigateTo("home")}>
              ← Kembali ke Beranda
            </button>
            <span className="toco-page-crumb">
              {activePage === "products" && "Halaman Barang Jualan & Flash Sale"}
              {activePage === "live-video" && "Halaman Live Streaming & Upload Video (Kamera)"}
              {activePage === "short" && "Halaman Short Video & Daftar Live"}
            </span>
          </div>
        )}

        {activePage === "home" && (
          <>
            <section className="toco-hero toco-yellow-hero">
              <div className="hero-content">
                <span className="hero-eyebrow">SI KUNING • BEBAS BIAYA ADMIN SELAMANYA</span>
                <h1 className="hero-title">
                  Belanja & Jualan Lebih Cepat dengan Live Streaming, Video Penjualan, Flash Sale & AI Seller
                </h1>
                <p className="hero-sub">Marketplace terintegrasi • Area aktif: {currentOutletObj.area}</p>
                <div className="hero-pillars">
                  <button type="button" className="pillar-pill clickable" onClick={() => navigateTo("live-video")}>
                    🔴 Live & Upload Video
                  </button>
                  <button type="button" className="pillar-pill clickable" onClick={() => navigateTo("products")}>
                    ⚡ Barang & Flash Sale
                  </button>
                  <button type="button" className="pillar-pill clickable" onClick={() => setIsAiChatOpen(true)}>
                    🤖 Konsultasi AI Seller
                  </button>
                </div>
              </div>
            </section>

            <section className="mode-banner">
              <div className="mode-tabs">
                <button
                  type="button"
                  className={`mode-tab ${serviceMode === "takeaway" ? "active" : ""}`}
                  onClick={() => setServiceMode("takeaway")}
                >
                  <strong>Take Away Cepat</strong>
                  <span>Ambil tanpa antre ({currentOutletObj.estWait})</span>
                </button>

                <button
                  type="button"
                  className={`mode-tab ${serviceMode === "wfc" ? "active" : ""}`}
                  onClick={() => setServiceMode("wfc")}
                >
                  <strong>Nongkrong / WFC</strong>
                  <span>Pesan dari meja & atur spot</span>
                </button>
              </div>

              <div className="scenario-hint">
                {serviceMode === "takeaway" ? (
                  <p>
                    <strong>Skenario 1 (Take Away):</strong> Pesan sebelum tiba di {currentOutletObj.name}, atur es/gula, dan langsung ambil di konter.
                  </p>
                ) : (
                  <p>
                    <strong>Skenario 2 (Nongkrong / WFC):</strong> Pilih paket bundle hemat, nomor meja, dan preferensi dekat stopkontak.
                  </p>
                )}
              </div>
            </section>

            {showFlashSale && (
              <FlashSaleSection
                outlet={currentOutletObj}
                refreshKey={flashSaleRefreshKey}
                onSelectFlashItem={(flashItem) => openCustomModal(flashItem)}
                onBackToAll={() => setShowFlashSale(false)}
              />
            )}

            <ProductFlashSaleManager
              refreshKey={productsRefreshKey + flashSaleRefreshKey}
              onProductsChanged={() => {
                setProductsRefreshKey((k) => k + 1);
                setLiveVideoRefreshKey((k) => k + 1);
              }}
              onFlashSaleChanged={() => setFlashSaleRefreshKey((k) => k + 1)}
            />

            <LiveVideoSection
              refreshKey={liveVideoRefreshKey + productsRefreshKey}
              onSelectProduct={(product) =>
                openCustomModal({
                  id: product.id,
                  name: product.title,
                  price: product.price,
                  category: product.category || "Signature Coffee",
                  desc: product.description || "",
                })
              }
            />

            <AiConsultationSection
              refreshKey={productsRefreshKey}
              onProductsChanged={() => setProductsRefreshKey((k) => k + 1)}
            />

            <section className="category-section">
              <div className="section-head">
                <h2>Kategori Pilihan</h2>
              </div>
              <div className="category-grid">
                {CATEGORY_CARDS.map((cat) => (
                  <button
                    type="button"
                    key={cat.id}
                    className={`cat-card ${activeCategory === cat.id ? "active" : ""}`}
                    onClick={() => setActiveCategory(cat.id)}
                  >
                    <span className="cat-icon-box" style={{ backgroundColor: cat.bg, color: cat.accent }}>
                      {cat.code}
                    </span>
                    <span className="cat-label">{cat.label}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="catalog-section">
              <div className="section-head">
                <h2>Dipilih Khusus Untukmu</h2>
                {activeCategory !== "Semua" && (
                  <button type="button" className="link-reset" onClick={() => setActiveCategory("Semua")}>
                    Lihat Semua
                  </button>
                )}
              </div>

              <main className="menu-grid">
                {filteredMenu.length === 0 ? (
                  <div className="empty-state">
                    <p>Menu tidak ditemukan untuk kata kunci tersebut.</p>
                  </div>
                ) : (
                  filteredMenu.map((item) => (
                    <article key={item.id} className="menu-card">
                      <div className="product-thumb" style={{ backgroundColor: item.thumbBg }}>
                        <span className="thumb-code">{item.thumbLabel}</span>
                        {item.stockNote && <span className="stock-tag">{item.stockNote}</span>}
                        <span className="thumb-cat">{item.category}</span>
                      </div>

                      <div className="product-body">
                        <h3 className="menu-name">{item.name}</h3>
                        <p className="menu-desc">{item.desc}</p>

                        <div className="price-row">
                          <span className="menu-price">{formatRupiah(item.price)}</span>
                        </div>

                        {item.originalPrice && (
                          <div className="discount-row">
                            <span className="menu-strike">{formatRupiah(item.originalPrice)}</span>
                            <span className="menu-discount">{item.discountLabel}</span>
                          </div>
                        )}

                        <div className="official-row">
                          <span className="official-badge">official</span>
                          <span className="store-name">
                            tocoffee • {currentOutletObj.area}
                          </span>
                        </div>

                        <div className="card-bottom-row">
                          <span className="sold-text">{item.soldCount}</span>
                          <button type="button" className="btn-add" onClick={() => openCustomModal(item)}>
                            + Pilih
                          </button>
                        </div>
                      </div>
                    </article>
                  ))
                )}
              </main>
            </section>

            <AnalyticsPanel outlet={currentOutletObj} menuItems={MENU_ITEMS} orderHistory={orderHistory} />
          </>
        )}

        {activePage === "products" && (
          <ProductFlashSaleManager
            refreshKey={productsRefreshKey + flashSaleRefreshKey}
            onProductsChanged={() => {
              setProductsRefreshKey((k) => k + 1);
              setLiveVideoRefreshKey((k) => k + 1);
            }}
            onFlashSaleChanged={() => setFlashSaleRefreshKey((k) => k + 1)}
          />
        )}

        {activePage === "live-video" && (
          <LiveVideoSection
            refreshKey={liveVideoRefreshKey + productsRefreshKey}
            onSelectProduct={(product) =>
              openCustomModal({
                id: product.id,
                name: product.title,
                price: product.price,
                category: product.category || "Signature Coffee",
                desc: product.description || "",
              })
            }
          />
        )}

        {activePage === "short" && (
          <ShortPage
            refreshKey={liveVideoRefreshKey + productsRefreshKey}
            onOpenLiveStudio={() => navigateTo("live-video")}
            onSelectProduct={(product) =>
              openCustomModal({
                id: product.id,
                name: product.title,
                price: product.price,
                category: product.category || "Signature Coffee",
                desc: product.description || "",
              })
            }
          />
        )}
      </div>

      <AiConsultationSection
        isOpen={isAiChatOpen}
        onClose={() => setIsAiChatOpen(false)}
        refreshKey={productsRefreshKey}
      />

      {/* Floating Cart Bar */}
      {totalItems > 0 && (
        <div className="floating-cart">
          <div>
            <strong>{totalItems} Item di Keranjang</strong>
            <span>{serviceMode === "takeaway" ? "Mode: Take Away" : "Mode: Nongkrong/WFC"}</span>
          </div>
          <button type="button" className="btn-primary" onClick={() => setIsCartOpen(true)}>
            Keranjang • {formatRupiah(totalPrice)}
          </button>
        </div>
      )}

      {/* Modal Info Menu Garis 3 */}
      {activeNavInfo && (
        <div className="modal-backdrop" onClick={() => setActiveNavInfo(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                {activeNavInfo === "account" && "Akun User tocoffee"}
                {activeNavInfo === "history" && "Riwayat Pesanan"}
                {activeNavInfo === "facilities" && "Info Outlet & Fasilitas WFC"}
                {activeNavInfo === "help" && "Bantuan Pemesanan"}
              </h3>
              <button type="button" className="btn-close" onClick={() => setActiveNavInfo(null)}>
                ×
              </button>
            </div>

            {activeNavInfo === "account" && (
              <div className="info-body">
                <p>
                  <strong>Member Kasual:</strong> Fadhli (Area BSD & Cisauk)
                </p>
                <p>
                  <strong>Poin Kopi:</strong> 120 Poin • <em>Voucher Diskon Rp5.000 tersedia</em>
                </p>
              </div>
            )}

            {activeNavInfo === "history" && (
              <div className="info-body">
                {orderHistory.length === 0 ? (
                  <p>Belum ada transaksi simulasi pada sesi ini.</p>
                ) : (
                  orderHistory.map((ord, idx) => (
                    <div key={`${ord.code}-${idx}`} className="history-item">
                      <strong>
                        {ord.code} • {ord.outletName}
                      </strong>
                      <span>{ord.detailInfo}</span>
                      <span>Total: {formatRupiah(ord.total)}</span>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeNavInfo === "facilities" && (
              <div className="info-body">
                <p>
                  <strong>tocoffee - Cisauk:</strong> Dekat akses komuter, cepat untuk <em>take away</em> pagi/sore, tersedia kursi kerja singkat.
                </p>
                <p>
                  <strong>tocoffee - BSD:</strong> Area meja panjang WFC, stopkontak di bar window, dan Wi-Fi untuk nongkrong atau tugas.
                </p>
              </div>
            )}

            {activeNavInfo === "help" && (
              <div className="info-body">
                <p>1. Pilih cabang (Cisauk atau BSD) dan mode (Take Away atau Nongkrong/WFC).</p>
                <p>2. Atur ukuran cup, es, dan gula sebelum masuk ke keranjang.</p>
                <p>3. Tunjukkan kode pesanan di konter barista saat status siap.</p>
              </div>
            )}

            <button type="button" className="btn-primary full-width" onClick={() => setActiveNavInfo(null)}>
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Modal Kustomisasi Menu */}
      {selectedProduct && (
        <div className="modal-backdrop" onClick={() => setSelectedProduct(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{selectedProduct.name}</h3>
              <button type="button" className="btn-close" onClick={() => setSelectedProduct(null)}>
                ×
              </button>
            </div>
            <p className="modal-desc">{selectedProduct.desc}</p>

            {selectedProduct.category !== "Snack" && (
              <>
                <div className="option-group">
                  <label>Ukuran Cup</label>
                  <div className="option-row">
                    {["Regular", "Large"].map((size) => (
                      <button
                        type="button"
                        key={size}
                        className={`opt-btn ${customSize === size ? "selected" : ""}`}
                        onClick={() => setCustomSize(size)}
                      >
                        {size} {size === "Large" ? "(+Rp4.000)" : ""}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="option-group">
                  <label>Level Es</label>
                  <div className="option-row">
                    {["Normal Ice", "Less Ice", "No Ice"].map((ice) => (
                      <button
                        type="button"
                        key={ice}
                        className={`opt-btn ${customIce === ice ? "selected" : ""}`}
                        onClick={() => setCustomIce(ice)}
                      >
                        {ice}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="option-group">
                  <label>Level Gula</label>
                  <div className="option-row">
                    {["Normal Sweet", "Less Sweet", "No Sugar"].map((sugar) => (
                      <button
                        type="button"
                        key={sugar}
                        className={`opt-btn ${customSugar === sugar ? "selected" : ""}`}
                        onClick={() => setCustomSugar(sugar)}
                      >
                        {sugar}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <div className="option-group">
              <label>Catatan Tambahan (Opsional)</label>
              <input
                type="text"
                className="text-input"
                placeholder="Contoh: Sedotan kertas / ekstra saus"
                value={itemNote}
                onChange={(e) => setItemNote(e.target.value)}
              />
            </div>

            <button type="button" className="btn-primary full-width" onClick={handleAddToCart}>
              Tambah ke Keranjang • {formatRupiah(selectedProduct.price + (customSize === "Large" ? 4000 : 0))}
            </button>
          </div>
        </div>
      )}

      {/* Modal Checkout Keranjang */}
      {isCartOpen && (
        <div className="modal-backdrop" onClick={() => setIsCartOpen(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Checkout ({serviceMode === "takeaway" ? "Take Away" : "Nongkrong / WFC"})</h3>
              <button type="button" className="btn-close" onClick={() => setIsCartOpen(false)}>
                ×
              </button>
            </div>

            <div className="cart-list">
              {cart.map((item) => (
                <div key={item.uid} className="cart-item">
                  <div className="cart-item-info">
                    <strong>{item.name}</strong>
                    <small>{item.options}</small>
                    {item.note && <small className="item-note">Catatan: {item.note}</small>}
                    <span>{formatRupiah(item.unitPrice * item.qty)}</span>
                  </div>
                  <div className="qty-control">
                    <button type="button" onClick={() => updateQty(item.uid, -1)}>
                      -
                    </button>
                    <span>{item.qty}</span>
                    <button type="button" onClick={() => updateQty(item.uid, 1)}>
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {serviceMode === "takeaway" ? (
              <div className="option-group">
                <label>Waktu Pengambilan (Skenario 1)</label>
                <div className="option-row">
                  {["Sekarang (~8 menit)", "15 Menit Lagi", "30 Menit Lagi"].map((time) => (
                    <button
                      type="button"
                      key={time}
                      className={`opt-btn ${pickupTime === time ? "selected" : ""}`}
                      onClick={() => setPickupTime(time)}
                    >
                      {time}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="option-group">
                  <label>Pilih Nomor Meja (Skenario 2)</label>
                  <select className="text-input" value={tableNumber} onChange={(e) => setTableNumber(e.target.value)}>
                    <option value="Meja 01 (Indoor AC)">Meja 01 (Indoor AC)</option>
                    <option value="Meja 04 (Bar Window - Colokan)">Meja 04 (Bar Window - Colokan)</option>
                    <option value="Meja 07 (Long Table WFC)">Meja 07 (Long Table WFC)</option>
                    <option value="Meja 10 (Outdoor Smoking)">Meja 10 (Outdoor Smoking)</option>
                  </select>
                </div>

                <div className="option-group">
                  <label>Preferensi WFC / Nongkrong</label>
                  <div className="option-row">
                    {["Dekat Stopkontak", "Wi-Fi Kencang", "Area Tenang"].map((need) => (
                      <button
                        type="button"
                        key={need}
                        className={`opt-btn ${wfcNeeds.includes(need) ? "selected" : ""}`}
                        onClick={() => toggleWfcNeed(need)}
                      >
                        {need}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <div className="option-group">
              <label>Metode Pembayaran</label>
              <div className="option-row">
                {["QRIS", "GoPay", "OVO", "Dana"].map((method) => (
                  <button
                    type="button"
                    key={method}
                    className={`opt-btn ${paymentMethod === method ? "selected" : ""}`}
                    onClick={() => setPaymentMethod(method)}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>

            <button type="button" className="btn-primary full-width" onClick={handleCheckout}>
              Bayar & Proses Pesanan • {formatRupiah(totalPrice)}
            </button>
          </div>
        </div>
      )}

      {renderDrawer()}
      <SellerStudioModal
        isOpen={isStudioOpen}
        initialTab={studioTab}
        onClose={() => setIsStudioOpen(false)}
        onFlashSaleChanged={() => setFlashSaleRefreshKey((k) => k + 1)}
        onLiveVideoChanged={() => setLiveVideoRefreshKey((k) => k + 1)}
      />
    </div>
  );
}