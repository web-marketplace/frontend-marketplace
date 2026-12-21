import { useState } from "react";

export default function SellerStudioPage({
  authUser,
  sellerStore,
  sellerLookupDone,
  storeLoading,
  storeError,
  storeSuccess,
  onCreateStore,
  onUpdateStoreName,
  onNavigate,
  onOpenQuickStudio,
  onOpenAiChat,
}) {
  const [storeNameInput, setStoreNameInput] = useState("");
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editStoreNameInput, setEditStoreNameInput] = useState("");
  const [editStoreAddressInput, setEditStoreAddressInput] = useState("");
  const [editError, setEditError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = storeNameInput.trim();
    if (trimmed.length < 2) return;
    const ok = await onCreateStore(trimmed);
    if (ok) {
      setStoreNameInput("");
    }
  };

  const openEditStoreModal = () => {
    setEditStoreNameInput(sellerStore?.storeName || sellerStore?.name || "");
    setEditStoreAddressInput(sellerStore?.storeAddress || sellerStore?.address || "");
    setEditError("");
    setIsEditModalOpen(true);
  };

  const handleEditStoreSubmit = (e) => {
    e.preventDefault();
    const trimmed = editStoreNameInput.trim();
    if (trimmed.length < 2) {
      setEditError("Nama toko minimal terdiri dari 2 karakter.");
      return;
    }
    const ok = onUpdateStoreName(trimmed, editStoreAddressInput.trim());
    if (ok) {
      setIsEditModalOpen(false);
      setEditError("");
    }
  };

  if (!sellerLookupDone) {
    return (
      <section className="seller-studio-page">
        <div className="auth-card seller-studio-loading">
          <span className="auth-eyebrow">SELLER STUDIO</span>
          <h2>Memuat informasi toko akun...</h2>
          <p>Mohon tunggu sebentar, kami sedang memeriksa data toko milik akun Anda.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="seller-studio-page">
      {!sellerStore ? (
        <div className="auth-layout seller-studio-layout">
          <div className="auth-hero-panel">
            <div className="auth-brand-row">
              <span className="toco-brand-badge">toco</span>
              <span className="brand-title">Seller Studio</span>
            </div>
            <span className="auth-eyebrow">BUKA TOKO GRATIS • 0% ADMIN</span>
            <h1 className="auth-hero-title">
              Mulai berjualan di toco market dengan toko milik Anda sendiri.
            </h1>
            <p className="auth-hero-desc">
              Semua produk, promo Flash Sale, Short Video, dan sesi Live Streaming akan tercatat langsung di bawah toko Anda.
            </p>
            <ul className="auth-feature-list">
              <li>
                <span className="auth-feature-dot" aria-hidden="true" />
                <span>Kelola produk &amp; pasang Flash Sale kapan saja</span>
              </li>
              <li>
                <span className="auth-feature-dot" aria-hidden="true" />
                <span>Live Selling interaktif &amp; upload video Shorts</span>
              </li>
              <li>
                <span className="auth-feature-dot" aria-hidden="true" />
                <span>Rekomendasi harga &amp; strategi dari AI Seller</span>
              </li>
            </ul>
          </div>

          <div className="auth-card">
            <span className="auth-eyebrow">PERSIAPAN TOKO</span>
            <h2>Buat toko Anda terlebih dahulu</h2>
            <p className="seller-studio-desc">
              Dengan toko sendiri, produk dan sesi live Anda tercatat sebagai milik akun ini. AI juga dapat membandingkannya dengan toko lain.
            </p>

            {storeError && (
              <div className="auth-alert auth-alert-error" role="alert">
                {storeError}
              </div>
            )}

            {storeSuccess && (
              <div className="auth-alert auth-alert-success" role="status">
                {storeSuccess}
              </div>
            )}

            <form className="auth-form" onSubmit={handleSubmit}>
              <div className="auth-field">
                <label htmlFor="seller-owner-name">Pemilik Akun</label>
                <input
                  id="seller-owner-name"
                  type="text"
                  value={`${authUser?.username || "-"} (${authUser?.email || "-"})`}
                  readOnly
                  disabled
                />
              </div>

              <div className="auth-field">
                <label htmlFor="store-name">Nama toko</label>
                <input
                  id="store-name"
                  type="text"
                  value={storeNameInput}
                  onChange={(e) => setStoreNameInput(e.target.value)}
                  placeholder="Contoh: Kopi Senja"
                  minLength={2}
                  disabled={storeLoading}
                  required
                />
              </div>

              <button type="submit" className="auth-submit-btn" disabled={storeLoading}>
                {storeLoading ? "Membuat toko..." : "Buat toko dan lanjutkan"}
              </button>
            </form>

            <p className="seller-studio-footnote">
              Anda bisa mulai menambahkan produk, video, dan sesi live setelah toko dibuat.
            </p>
          </div>
        </div>
      ) : (
        <div className="seller-studio-dashboard">
          <div className="seller-studio-banner">
            <div>
              <h1 className="seller-studio-store-title">
                {sellerStore.storeName || sellerStore.name}
              </h1>
              {sellerStore.address && (
                <p className="seller-studio-store-meta">{sellerStore.address}</p>
              )}
            </div>
            <button type="button" className="btn-outline" onClick={openEditStoreModal}>
              Ubah Nama Toko
            </button>
          </div>

          {storeError && (
            <div className="auth-alert auth-alert-error" role="alert">
              {storeError}
            </div>
          )}

          {storeSuccess && (
            <div className="auth-alert auth-alert-success" role="status">
              {storeSuccess}
            </div>
          )}

          <div className="seller-studio-grid">
            <button type="button" className="seller-action-card" onClick={() => onNavigate("products")}>
              <span className="seller-action-badge">KATALOG</span>
              <h3>Produk &amp; Flash Sale</h3>
              <p>Tambah produk jualan baru, atur harga &amp; stok, serta pasang promo Flash Sale.</p>
            </button>

            <button type="button" className="seller-action-card" onClick={() => onNavigate("live-video")}>
              <span className="seller-action-badge">LIVE &amp; VIDEO</span>
              <h3>Studio Live &amp; Video</h3>
              <p>Mulai siaran live selling interaktif atau unggah video Shorts produk Anda.</p>
            </button>

            <button type="button" className="seller-action-card" onClick={onOpenQuickStudio}>
              <span className="seller-action-badge">MODAL CEPAT</span>
              <h3>Akses Cepat Seller Studio</h3>
              <p>Buka panel cepat untuk kelola jadwal live dan flash sale dalam satu tempat.</p>
            </button>

            <button type="button" className="seller-action-card" onClick={() => onNavigate("seller-feedback")}>
              <span className="seller-action-badge">MASUKAN BUYER</span>
              <h3>Saran &amp; Feedback</h3>
              <p>Lihat saran, kritik, dan penilaian dari buyer untuk pengembangan toko Anda.</p>
            </button>

            <button type="button" className="seller-action-card" onClick={onOpenAiChat}>
              <span className="seller-action-badge">AI SELLER</span>
              <h3>Konsultasi AI Seller</h3>
              <p>Minta rekomendasi harga, perbandingan kompetitor, dan copywriting produk.</p>
            </button>
          </div>

          {isEditModalOpen && (
            <div className="modal-backdrop" onClick={() => setIsEditModalOpen(false)}>
              <div
                className="modal-box logout-confirm-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="edit-store-modal-title"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="modal-header">
                  <h3 id="edit-store-modal-title">Ubah Nama Toko</h3>
                  <button
                    type="button"
                    className="btn-close"
                    aria-label="Tutup dialog ubah nama toko"
                    onClick={() => setIsEditModalOpen(false)}
                  >
                    ×
                  </button>
                </div>

                <form className="auth-form" onSubmit={handleEditStoreSubmit} noValidate>
                  {editError && (
                    <div className="auth-alert auth-alert-error" role="alert">
                      {editError}
                    </div>
                  )}
                  <div className="auth-field">
                    <label htmlFor="edit-store-name-input">Nama Toko</label>
                    <input
                      id="edit-store-name-input"
                      type="text"
                      value={editStoreNameInput}
                      onChange={(e) => setEditStoreNameInput(e.target.value)}
                      placeholder="Masukkan nama toko baru"
                      minLength={2}
                      autoFocus
                      required
                    />
                  </div>
                  <div className="auth-field">
                    <label htmlFor="edit-store-address-input">Alamat User / Toko</label>
                    <textarea
                      id="edit-store-address-input"
                      className="auth-textarea"
                      rows={3}
                      value={editStoreAddressInput}
                      onChange={(e) => setEditStoreAddressInput(e.target.value)}
                      placeholder="Masukkan alamat lengkap Anda..."
                    />
                  </div>
                  <div className="logout-confirm-actions">
                    <button type="button" className="btn-outline" onClick={() => setIsEditModalOpen(false)}>
                      Batal
                    </button>
                    <button type="submit" className="btn-primary">
                      Selesai
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
