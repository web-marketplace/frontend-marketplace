export const OUTLETS = [
  { id: "cisauk", name: "toco market - Cisauk", area: "Cisauk, Kab. Tangerang", estWait: "5–8 mnt" },
  { id: "bsd", name: "toco market - BSD", area: "BSD City, Tangerang", estWait: "8–12 mnt" }
];

export const CATEGORY_CARDS = [
  { id: "Semua", label: "Semua Menu", code: "ALL", bg: "#fff4d6", accent: "#b87400" },
  { id: "Signature Coffee", label: "Signature Coffee", code: "COF", bg: "#f4ebe2", accent: "#5c3820" },
  { id: "Non-Coffee", label: "Non-Coffee", code: "NON", bg: "#e8f5ec", accent: "#1e6b38" },
  { id: "Snack", label: "Snack & Pastry", code: "SNK", bg: "#fef0e6", accent: "#b54b14" },
  { id: "Paket Bundle", label: "Paket WFC Hemat", code: "WFC", bg: "#e9f0fe", accent: "#1d4ed8" }
];

export const MENU_ITEMS = [
  {
    id: "tc-01",
    name: "Kopi Susu Gula Aren",
    category: "Signature Coffee",
    price: 18000,
    originalPrice: 21000,
    discountLabel: "-14%",
    soldCount: "Terjual 320+",
    stockNote: "",
    thumbBg: "#f3e5d8",
    thumbLabel: "AREN",
    prepMins: 5,
    badge: "Best Seller",
    desc: "Espresso house blend, susu segar, dan gula aren organik."
  },
  {
    id: "tc-02",
    name: "Americano Cisauk",
    category: "Signature Coffee",
    price: 15000,
    originalPrice: null,
    discountLabel: "",
    soldCount: "Terjual 210+",
    stockNote: "Cepat Saji",
    thumbBg: "#ece7e2",
    thumbLabel: "AMRC",
    prepMins: 3,
    badge: "Komuter",
    desc: "Double shot espresso dingin, pas buat komuter pagi sebelum kereta/kerja."
  },
  {
    id: "tc-03",
    name: "Matcha Latte",
    category: "Non-Coffee",
    price: 20000,
    originalPrice: 23000,
    discountLabel: "-13%",
    soldCount: "Terjual 165+",
    stockNote: "",
    thumbBg: "#e3f2e6",
    thumbLabel: "MTCH",
    prepMins: 5,
    badge: "Favorit",
    desc: "Matcha berpadu susu creamy dengan manis pas."
  },
  {
    id: "tc-04",
    name: "Butter Croissant",
    category: "Snack",
    price: 14000,
    originalPrice: null,
    discountLabel: "",
    soldCount: "Terjual 145+",
    stockNote: "Sisa 6",
    thumbBg: "#fdf0dc",
    thumbLabel: "CRSN",
    prepMins: 2,
    badge: "Cocok WFC",
    desc: "Croissant renyah hangat yang dipanggang setiap pagi."
  },
  {
    id: "tc-05",
    name: "Paket WFC Hemat (Kopi + Croissant)",
    category: "Paket Bundle",
    price: 28000,
    originalPrice: 32000,
    discountLabel: "-12%",
    soldCount: "Terjual 190+",
    stockNote: "Hemat Rp4rb",
    thumbBg: "#fff3d1",
    thumbLabel: "WFC1",
    prepMins: 6,
    badge: "Bundle WFC",
    desc: "1 Kopi Susu Gula Aren + 1 Butter Croissant untuk teman kerja."
  },
  {
    id: "tc-06",
    name: "Paket Nongkrong Berdua",
    category: "Paket Bundle",
    price: 45000,
    originalPrice: 52000,
    discountLabel: "-13%",
    soldCount: "Terjual 95+",
    stockNote: "",
    thumbBg: "#fce8e6",
    thumbLabel: "DUO",
    prepMins: 7,
    badge: "Sharing",
    desc: "2 Signature Coffee pilihan + 1 porsi camilan gurih."
  }
];