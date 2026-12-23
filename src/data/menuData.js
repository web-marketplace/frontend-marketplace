export const OUTLETS = [
  { id: "cisauk", name: "toco market - Cisauk", area: "Cisauk, Kab. Tangerang", estWait: "5–8 mnt" },
  { id: "bsd", name: "toco market - BSD", area: "BSD City, Tangerang", estWait: "8–12 mnt" }
];

export const CATEGORY_CARDS = [
  { id: "Semua", label: "Semua Produk", code: "ALL", bg: "#fff4d6", accent: "#b87400" },
  { id: "Makanan & Minuman", label: "Makanan & Minuman", code: "F&B", bg: "#fef0e6", accent: "#b54b14" },
  { id: "Rumah Tangga", label: "Rumah Tangga", code: "HOME", bg: "#e8f5ec", accent: "#1e6b38" },
  { id: "Buku", label: "Buku", code: "BOOK", bg: "#e9f0fe", accent: "#1d4ed8" },
  { id: "Perawatan Tubuh", label: "Perawatan Tubuh", code: "CARE", bg: "#f3e8ff", accent: "#6d28d9" },
  { id: "Kesehatan", label: "Kesehatan", code: "HLTH", bg: "#e0f2fe", accent: "#0369a1" },
  { id: "Office & Stationery", label: "Office & Stationery", code: "OFFC", bg: "#f3f4f6", accent: "#374151" },
  { id: "Audio & Kamera", label: "Audio & Kamera", code: "CAM", bg: "#fce7f3", accent: "#be185d" },
  { id: "Mainan & Hobi", label: "Mainan & Hobi", code: "HOBI", bg: "#fef9c3", accent: "#a16207" }
];

export const SAMPLE_PRODUCTS = [
  { id: "sample-food-01", name: "Kentang Goreng Crispy", category: "Makanan & Minuman", price: 15000, priceLabel: "Rp15.000", soldCount: "Contoh produk", stockNote: "Stok contoh", thumbBg: "#fff3d1", thumbLabel: "FOOD", desc: "Kentang goreng renyah untuk teman santai." },
  { id: "sample-home-01", name: "Botol Minum Stainless 500 ml", category: "Rumah Tangga", price: 45000, priceLabel: "Rp45.000", soldCount: "Contoh produk", stockNote: "Stok contoh", thumbBg: "#e8f5ec", thumbLabel: "HOME", desc: "Botol minum praktis untuk aktivitas harian." },
  { id: "sample-book-01", name: "Jurnal Catatan Harian", category: "Buku", price: 28000, priceLabel: "Rp28.000", soldCount: "Contoh produk", stockNote: "Stok contoh", thumbBg: "#e9f0fe", thumbLabel: "BOOK", desc: "Jurnal untuk mencatat ide dan kegiatan." },
  { id: "sample-care-01", name: "Sabun Mandi Herbal", category: "Perawatan Tubuh", price: 18000, priceLabel: "Rp18.000", soldCount: "Contoh produk", stockNote: "Stok contoh", thumbBg: "#f3e8ff", thumbLabel: "CARE", desc: "Sabun mandi dengan aroma herbal yang segar." },
  { id: "sample-health-01", name: "Paket Masker Medis", category: "Kesehatan", price: 22000, priceLabel: "Rp22.000", soldCount: "Contoh produk", stockNote: "Stok contoh", thumbBg: "#e0f2fe", thumbLabel: "HEAL", desc: "Masker sekali pakai untuk kebutuhan harian." },
  { id: "sample-office-01", name: "Paket Alat Tulis", category: "Office & Stationery", price: 32000, priceLabel: "Rp32.000", soldCount: "Contoh produk", stockNote: "Stok contoh", thumbBg: "#f3f4f6", thumbLabel: "OFFC", desc: "Perlengkapan alat tulis untuk sekolah dan kantor." },
  { id: "sample-audio-01", name: "Earphone Kabel", category: "Audio & Kamera", price: 59000, priceLabel: "Rp59.000", soldCount: "Contoh produk", stockNote: "Stok contoh", thumbBg: "#fce7f3", thumbLabel: "AUDIO", desc: "Earphone kabel dengan mikrofon bawaan." },
  { id: "sample-hobby-01", name: "Set Balok Konstruksi", category: "Mainan & Hobi", price: 68000, priceLabel: "Rp68.000", soldCount: "Contoh produk", stockNote: "Stok contoh", thumbBg: "#fef9c3", thumbLabel: "HOBI", desc: "Balok konstruksi untuk aktivitas kreatif." },
].map((product) => ({ ...product, isSample: true, storeName: "Toko Contoh" }));

