import { useEffect, useState } from "react";
import { api, DEFAULT_SELLER_ID } from "../api/client";
import { useLang } from "../i18n/translations";
import { CATEGORY_CARDS } from "../data/menuData";

const formatRupiah = (num) => "Rp" + Number(num || 0).toLocaleString("id-ID");
const formatPriceInput = (value) => String(value).replace(/\D/g, "").replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export default function ProductFlashSaleManager({
  refreshKey = 0,
  onProductsChanged,
  onFlashSaleChanged,
}) {
  const { lang, t } = useLang();
  const isEn = lang === "en";
  const [products, setProducts] = useState([]);
  const [flashSales, setFlashSales] = useState([]);
  const [orders, setOrders] = useState([]);
  const [statusMsg, setStatusMsg] = useState({ type: "", text: "" });

  // Product CRUD form
  const [editingProductId, setEditingProductId] = useState(null);
  const [prodTitle, setProdTitle] = useState("");
  const [prodCategory, setProdCategory] = useState(CATEGORY_CARDS.find((category) => category.id !== "Semua")?.id || "Umum");
  const [prodPrice, setProdPrice] = useState("25000");
  const [prodStock, setProdStock] = useState("30");
  const [prodDesc, setProdDesc] = useState("");

  // Flash Sale Campaign CRUD form
  const [fsTitle, setFsTitle] = useState("");
  const [fsDurationHours, setFsDurationHours] = useState("3");
  const [fsStatus, setFsStatus] = useState("ACTIVE");
  const [realtimeNow, setRealtimeNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setRealtimeNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Add Product to Flash Sale form
  const [targetCampaignId, setTargetCampaignId] = useState("");
  const [targetProductId, setTargetProductId] = useState("");
  const [promoPrice, setPromoPrice] = useState("15.000");
  const [promoQuota, setPromoQuota] = useState("10");
  const [maxPerBuyer, setMaxPerBuyer] = useState("2");

  const showNotice = (type, text) => setStatusMsg({ type, text });

  const loadData = async () => {
    try {
      const [prods, sales, orderList] = await Promise.all([
        api.getProducts(DEFAULT_SELLER_ID),
        api.getFlashSales(DEFAULT_SELLER_ID),
        api.getOrders("").catch(() => []),
      ]);
      setProducts(prods);
      setFlashSales(sales);
      setOrders(Array.isArray(orderList) ? orderList : []);

      if (prods.length > 0 && !targetProductId) {
        setTargetProductId(prods[0].id);
      }
      if (sales.length > 0 && !targetCampaignId) {
        setTargetCampaignId(sales[0].id);
      }
    } catch (err) {
      showNotice("error", err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, [refreshKey]);

  const handleConfirmOrderPayment = async (orderId) => {
    try {
      await api.confirmOrderPayment(orderId);
      await loadData();
      showNotice("success", "Pembayaran dikonfirmasi lunas! Layar buyer otomatis diperbarui.");
    } catch (err) {
      showNotice("error", err.message);
    }
  };

  const handleCancelOrder = async (orderId) => {
    try {
      await api.cancelOrder(orderId);
      await loadData();
      showNotice("success", "Pesanan dibatalkan.");
    } catch (err) {
      showNotice("error", err.message);
    }
  };

  // --- Product CRUD Handlers ---
  const resetProductForm = () => {
    setEditingProductId(null);
    setProdTitle("");
    setProdCategory(CATEGORY_CARDS.find((category) => category.id !== "Semua")?.id || "Umum");
    setProdPrice("25000");
    setProdStock("30");
    setProdDesc("");
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: prodTitle.trim(),
        category: prodCategory.trim() || "Umum",
        price: Number(String(prodPrice).replace(/\D/g, "")),
        stock: Number(prodStock),
        description: prodDesc.trim(),
      };
      if (editingProductId) {
        await api.updateProduct(editingProductId, payload);
        showNotice("success", "Barang jualan berhasil diperbarui.");
      } else {
        const created = await api.createProduct({
          sellerId: DEFAULT_SELLER_ID,
          ...payload,
        });
        setTargetProductId(created.id);
        showNotice("success", `"${created.title}" berhasil ditambahkan ke barang jualan.`);
      }
      resetProductForm();
      await loadData();
      onProductsChanged?.();
    } catch (err) {
      showNotice("error", err.message);
    }
  };

  const handleEditProduct = (prod) => {
    setEditingProductId(prod.id);
    setProdTitle(prod.title);
    setProdCategory(prod.category);
    setProdPrice(formatPriceInput(prod.price));
    setProdStock(String(prod.stock));
    setProdDesc(prod.description || "");
  };

  const handleDeleteProduct = async (id) => {
    try {
      await api.deleteProduct(id);
      if (editingProductId === id) resetProductForm();
      await loadData();
      onProductsChanged?.();
      onFlashSaleChanged?.();
      showNotice("success", "Barang jualan dihapus.");
    } catch (err) {
      showNotice("error", err.message);
    }
  };

  const handleQuickAssignToFlashSale = (prod) => {
    setTargetProductId(prod.id);
    setPromoPrice(String(Math.max(1000, Math.round(prod.price * 0.7))));
    document.getElementById("flash-sale-manager-section")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    showNotice("success", `Produk "${prod.title}" siap dimasukkan ke Flash Sale di bawah.`);
  };

  // --- Flash Sale CRUD Handlers ---
  const handleCreateCampaign = async (e) => {
    e.preventDefault();
    if (!fsTitle.trim()) return;
    try {
      const startAt = new Date();
      const endAt = new Date(startAt.getTime() + Number(fsDurationHours || 2) * 3600 * 1000);
      const created = await api.createFlashSale({
        sellerId: DEFAULT_SELLER_ID,
        title: fsTitle.trim(),
        startAt: startAt.toISOString(),
        endAt: endAt.toISOString(),
        status: fsStatus,
        items: [],
      });
      setFsTitle("");
      setTargetCampaignId(created.id);
      await loadData();
      onFlashSaleChanged?.();
      showNotice("success", `Campaign "${created.title}" dibuat. Sekarang masukkan barang jualan di sebelah kanan.`);
    } catch (err) {
      showNotice("error", err.message);
    }
  };

  const handleAddProductToFlashSale = async (e) => {
    e.preventDefault();
    if (!targetCampaignId || !targetProductId) {
      showNotice("error", "Pilih campaign Flash Sale dan barang jualan terlebih dahulu.");
      return;
    }
    try {
      await api.addFlashSaleItem(targetCampaignId, {
        productId: targetProductId,
        promoPrice: Number(String(promoPrice).replace(/\D/g, "")),
        quota: Number(promoQuota),
        maxPerBuyer: Number(maxPerBuyer),
      });
      await loadData();
      onFlashSaleChanged?.();
      showNotice("success", "Barang jualan berhasil dimasukkan ke Flash Sale!");
    } catch (err) {
      showNotice("error", err.message);
    }
  };

  const handleToggleCampaignStatus = async (fs) => {
    try {
      const next = fs.status === "ACTIVE" ? "ENDED" : "ACTIVE";
      await api.updateFlashSale(fs.id, { status: next });
      await loadData();
      onFlashSaleChanged?.();
      showNotice("success", `Status campaign diubah menjadi ${next}.`);
    } catch (err) {
      showNotice("error", err.message);
    }
  };

  const handleDeleteCampaign = async (id) => {
    try {
      await api.deleteFlashSale(id);
      await loadData();
      onFlashSaleChanged?.();
      showNotice("success", "Campaign Flash Sale dihapus.");
    } catch (err) {
      showNotice("error", err.message);
    }
  };

  const handleDeleteFlashSaleItem = async (flashSaleId, itemId) => {
    try {
      await api.deleteFlashSaleItem(flashSaleId, itemId);
      await loadData();
      onFlashSaleChanged?.();
      showNotice("success", "Item dihapus dari Flash Sale.");
    } catch (err) {
      showNotice("error", err.message);
    }
  };

  return (
    <>
      {statusMsg.text && (
        <div className={`studio-alert ${statusMsg.type === "error" ? "error" : "success"}`}>
          {statusMsg.text}
        </div>
      )}

      {/* SESSION: BARANG JUALAN SELLER (CRUD) */}
      <section id="seller-products-section" className="toco-section">
        <div className="toco-section-header">
          <div>
            <div className="toco-eyebrow">{t("mgrProductsEyebrow")}</div>
            <h2 className="toco-section-title">{t("mgrProductsTitle")}</h2>
            <p className="toco-section-sub">
              {isEn
                ? "Add products manually so they can be assigned to Flash Sales, Live Streams, or Short Videos."
                : "Tambahkan barang jualan secara manual agar bisa langsung dimasukkan ke Flash Sale, Live Streaming, maupun Video Penjualan."}
            </p>
          </div>
        </div>

        <div className="toco-crud-split">
          <form className="toco-ai-form" onSubmit={handleSaveProduct}>
            <h3 className="toco-subblock-title">
              {editingProductId
                ? isEn ? "Edit Product" : "Edit Barang Jualan"
                : isEn ? "Add New Product" : "Tambah Barang Jualan Baru"}
            </h3>
            <label className="toco-field">
              <span>{isEn ? "Product Name" : "Nama Barang"}</span>
              <input
                type="text"
                placeholder={isEn ? "e.g., Wireless Earbuds / Matcha Latte" : "Misal: Earbuds Wireless / Kopi Matcha"}
                value={prodTitle}
                onChange={(e) => setProdTitle(e.target.value)}
                required
              />
            </label>
            <div className="toco-field-row">
              <label className="toco-field">
                <span>{isEn ? "Category" : "Kategori"}</span>
                <select
                  value={prodCategory}
                  onChange={(e) => setProdCategory(e.target.value)}
                  required
                >
                  {CATEGORY_CARDS.filter((category) => category.id !== "Semua").map((category) => (
                    <option key={category.id} value={category.id}>{category.label}</option>
                  ))}
                  {!CATEGORY_CARDS.some((category) => category.id === prodCategory) && (
                    <option value={prodCategory}>{prodCategory}</option>
                  )}
                </select>
              </label>
              <label className="toco-field">
                <span>{isEn ? "Normal Price (Rp)" : "Harga Normal (Rp)"}</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={prodPrice}
                  onChange={(e) => setProdPrice(formatPriceInput(e.target.value))}
                  placeholder="25.000"
                  required
                />
              </label>
            </div>
            <div className="toco-field-row">
              <label className="toco-field">
                <span>{isEn ? "Available Stock" : "Stok Tersedia"}</span>
                <input
                  type="number"
                  min={0}
                  value={prodStock}
                  onChange={(e) => setProdStock(e.target.value)}
                  required
                />
              </label>
              <label className="toco-field">
                <span>{isEn ? "Short Description" : "Deskripsi Singkat"}</span>
                <input
                  type="text"
                  placeholder={isEn ? "Product details..." : "Keterangan produk..."}
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                />
              </label>
            </div>
            <div className="toco-btn-row">
              <button type="submit" className="toco-btn-yellow">
                {editingProductId
                  ? isEn ? "💾 Save Changes" : "💾 Simpan Perubahan"
                  : isEn ? "+ Add Product" : "+ Tambah Barang Jualan"}
              </button>
              {editingProductId && (
                <button type="button" className="toco-btn-outline" onClick={resetProductForm}>
                  {isEn ? "Cancel" : "Batal"}
                </button>
              )}
            </div>
          </form>

          <div>
            <h3 className="toco-subblock-title">Daftar Barang Jualan ({products.length})</h3>
            <div className="studio-list">
              {products.map((p) => (
                <div key={p.id} className="studio-item-card">
                  <div>
                    <strong>{p.title}</strong>
                    <small className="muted">
                      {p.category} • {formatRupiah(p.price)} • Stok: {p.stock}
                      {p.reviewCount > 0 ? ` • ★ ${p.ratingAvg} (${p.reviewCount} ulasan)` : " • Belum ada rating"}
                      {p.isTrustedStore ? " • ✓ Toko Terpercaya" : ""}
                      {p.seller?.storeAddress ? ` • 📍 ${p.seller.storeAddress}` : ""}
                    </small>
                  </div>
                  <div className="studio-actions">
                    <button type="button" onClick={() => handleQuickAssignToFlashSale(p)}>
                      ⚡ +Flash Sale
                    </button>
                    <button type="button" onClick={() => handleEditProduct(p)}>
                      Edit
                    </button>
                    <button type="button" className="danger" onClick={() => handleDeleteProduct(p.id)}>
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SESSION: PASANG FLASH SALE MANUAL (CRUD) */}
      <section id="flash-sale-manager-section" className="toco-section">
        <div className="toco-section-header">
          <div>
            <div className="toco-eyebrow">{t("mgrFlashEyebrow")}</div>
            <h2 className="toco-section-title">{t("mgrFlashTitle")}</h2>
            <p className="toco-section-sub">
              Buat sesi Flash Sale secara manual lalu masukkan barang jualan dengan harga promo dan kuota khusus.
            </p>
          </div>
        </div>

        <div className="toco-crud-split">
          <form className="toco-ai-form" onSubmit={handleCreateCampaign}>
            <h3 className="toco-subblock-title">{isEn ? "1. Create Flash Sale Campaign" : "1. Buat Campaign Flash Sale"}</h3>
            <label className="toco-field">
              <span>{isEn ? "Campaign Name" : "Nama Campaign"}</span>
              <input
                type="text"
                placeholder={isEn ? "e.g., 3 PM Flash Sale" : "Misal: Flash Sale Jam 15.00"}
                value={fsTitle}
                onChange={(e) => setFsTitle(e.target.value)}
                required
              />
            </label>
            <div className="toco-field-row">
              <label className="toco-field">
                <span>{isEn ? "Duration (Hours)" : "Durasi (Jam)"}</span>
                <select value={fsDurationHours} onChange={(e) => setFsDurationHours(e.target.value)} required>
                  {[1, 2, 3, 4, 6, 8, 12, 24].map((hours) => (
                    <option key={hours} value={hours}>{hours} {isEn ? (hours === 1 ? "hour" : "hours") : "jam"}</option>
                  ))}
                </select>
                <small>
                  {isEn ? "Starts now:" : "Mulai sekarang:"} {new Intl.DateTimeFormat(isEn ? "en-GB" : "id-ID", {
                    timeZone: "Asia/Jakarta",
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  }).format(realtimeNow)} WIB
                </small>
              </label>
              <label className="toco-field">
                <span>{isEn ? "Initial Status" : "Status Awal"}</span>
                <select value={fsStatus} onChange={(e) => setFsStatus(e.target.value)}>
                  <option value="ACTIVE">{isEn ? "ACTIVE (Live Now)" : "ACTIVE (Langsung Jalan)"}</option>
                  <option value="DRAFT">DRAFT</option>
                </select>
              </label>
            </div>
            <button type="submit" className="toco-btn-dark">
              {isEn ? "+ Create Flash Sale Campaign" : "+ Buat Campaign Flash Sale"}
            </button>
          </form>

          <form className="toco-ai-form" onSubmit={handleAddProductToFlashSale}>
            <h3 className="toco-subblock-title">{isEn ? "2. Assign Product to Flash Sale" : "2. Masukkan Barang ke Flash Sale"}</h3>
            <label className="toco-field">
              <span>{isEn ? "Select Flash Sale Campaign" : "Pilih Campaign Flash Sale"}</span>
              <select
                value={targetCampaignId}
                onChange={(e) => setTargetCampaignId(e.target.value)}
                required
              >
                {flashSales.length === 0 && <option value="">{isEn ? "No campaigns yet" : "Belum ada campaign"}</option>}
                {flashSales.map((fs) => (
                  <option key={fs.id} value={fs.id}>
                    {fs.title} ({fs.status})
                  </option>
                ))}
              </select>
            </label>
            <label className="toco-field">
              <span>{isEn ? "Select Product" : "Pilih Barang Jualan"}</span>
              <select
                value={targetProductId}
                onChange={(e) => setTargetProductId(e.target.value)}
                required
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({formatRupiah(p.price)} • {isEn ? "Stock" : "Stok"} {p.stock})
                  </option>
                ))}
              </select>
            </label>
            <div className="toco-field-row">
              <label className="toco-field">
                <span>{isEn ? "Promo Price (Rp)" : "Harga Promo (Rp)"}</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={promoPrice}
                  onChange={(e) => setPromoPrice(formatPriceInput(e.target.value))}
                  placeholder="15.000"
                  required
                />
              </label>
              <label className="toco-field">
                <span>{isEn ? "Quota & Max/Buyer" : "Kuota & Maks/Pembeli"}</span>
                <div style={{ display: "flex", gap: "6px" }}>
                  <input
                    type="number"
                    min={1}
                    value={promoQuota}
                    onChange={(e) => setPromoQuota(e.target.value)}
                    title="Kuota Promo"
                    required
                  />
                  <input
                    type="number"
                    min={1}
                    value={maxPerBuyer}
                    onChange={(e) => setMaxPerBuyer(e.target.value)}
                    title="Maks per Pembeli"
                    required
                  />
                </div>
              </label>
            </div>
            <button type="submit" className="toco-btn-yellow">
              {isEn ? "⚡ Add to Flash Sale" : "⚡ Masukkan ke Flash Sale"}
            </button>
          </form>
        </div>

        <div className="toco-subblock">
          <h3 className="toco-subblock-title">Daftar Campaign Flash Sale ({flashSales.length})</h3>
          <div className="studio-list">
            {flashSales.map((fs) => (
              <div key={fs.id} className="studio-item-card" style={{ flexDirection: "column" }}>
                <div style={{ width: "100%", display: "flex", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
                  <div>
                    <strong>{fs.title}</strong>
                    <small className="muted">
                      Status: <b>{fs.status}</b> • {fs.items?.length || 0} barang promo
                    </small>
                  </div>
                  <div className="studio-actions">
                    <button type="button" onClick={() => handleToggleCampaignStatus(fs)}>
                      {fs.status === "ACTIVE" ? "Akhiri" : "Aktifkan"}
                    </button>
                    <button type="button" className="danger" onClick={() => handleDeleteCampaign(fs.id)}>
                      Hapus Campaign
                    </button>
                  </div>
                </div>

                {fs.items?.length > 0 && (
                  <div className="toco-fs-items-list">
                    {fs.items.map((item) => (
                      <div key={item.id} className="toco-fs-item-chip">
                        <span>
                          <b>{item.product?.title}</b> • {formatRupiah(item.promoPrice)} (Terjual {item.soldCount}/{item.quota})
                        </span>
                        <button
                          type="button"
                          className="danger"
                          onClick={() => handleDeleteFlashSaleItem(fs.id, item.id)}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SESSION: VERIFIKASI PEMBAYARAN TRANSFER (SELLER) */}
      <section id="seller-orders-section" className="toco-section">
        <div className="toco-section-header">
          <div>
            <div className="toco-eyebrow">{t("mgrOrdersEyebrow")}</div>
            <h2 className="toco-section-title">{t("mgrOrdersTitle")} ({orders.length})</h2>
            <p className="toco-section-sub">
              Buyer tidak dapat menyelesaikan pembayaran sendiri. Konfirmasi pesanan di bawah setelah transfer dari buyer benar-benar masuk.
            </p>
          </div>
          <button type="button" className="toco-btn-outline" onClick={loadData}>
            ↻ Refresh Pesanan
          </button>
        </div>

        {orders.length === 0 ? (
          <p className="muted">Belum ada pesanan masuk.</p>
        ) : (
          <div className="studio-list">
            {orders.map((ord) => (
              <div key={ord.id} className="studio-item-card" style={{ flexDirection: "column", gap: "6px" }}>
                <div style={{ width: "100%", display: "flex", justifyContent: "space-between", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                  <div>
                    <strong>
                      {ord.orderCode} • {ord.buyerName} ({formatRupiah(ord.totalAmount)}) — {ord.paymentMethod}
                    </strong>
                    <small className="muted" style={{ display: "block" }}>
                      {ord.detailInfo || ord.outletName} • {new Date(ord.createdAt).toLocaleString("id-ID")} • Status:{" "}
                      <b className={`order-status-text ${ord.status === "PAID" ? "paid" : ord.status === "CANCELLED" ? "cancelled" : "pending"}`}>
                        {ord.status === "PENDING_PAYMENT" ? "⏳ Menunggu Transfer" : ord.status === "PAID" ? "✅ Lunas (Terverifikasi)" : "❌ Dibatalkan"}
                      </b>
                    </small>
                    {ord.transferRef && (
                      <small className="order-transfer-ref">
                        Bukti/Ref Transfer: {ord.transferRef}
                      </small>
                    )}
                  </div>
                  <div className="studio-actions">
                    {ord.status === "PENDING_PAYMENT" && (
                      <>
                        <button
                          type="button"
                          className="toco-btn-yellow"
                          onClick={() => handleConfirmOrderPayment(ord.id)}
                        >
                          {t("mgrConfirmPaid")}
                        </button>
                        <button
                          type="button"
                          className="danger"
                          onClick={() => handleCancelOrder(ord.id)}
                        >
                          Batalkan
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
