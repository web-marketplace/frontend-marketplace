import { useEffect, useLayoutEffect, useState } from "react";
import { OUTLETS, CATEGORY_CARDS, SAMPLE_PRODUCTS } from "./data/menuData";
import FlashSaleSection from "./components/FlashSaleSection";
import SellerStudioModal from "./components/SellerStudioModal";
import LiveVideoSection from "./components/LiveVideoSection";
import AiConsultationSection from "./components/AiConsultationSection";
import ProductFlashSaleManager from "./components/ProductFlashSaleManager";
import ShortPage from "./components/ShortPage";
import FeedbackSection from "./components/FeedbackSection";
import AuthPage from "./components/AuthPage";
import SellerStudioPage from "./components/SellerStudioPage";
import SellerFeedbackSection from "./components/SellerFeedbackSection";
import TocominLogo from "./components/TocominLogo";
import { api, setActiveSellerId } from "./api/client";
import { useLang } from "./i18n/translations";
import "./App.css";

const formatRupiah = (num) => (typeof num === "number" && Number.isFinite(num) ? "Rp" + num.toLocaleString("id-ID") : "Harga tidak tertera");

const DRINK_CATEGORIES = new Set(["Signature Coffee", "Non-Coffee", "Paket Bundle"]);
const SELLER_PAGES = new Set(["seller-studio", "products", "live-video", "seller-feedback"]);
const COURIER_RATES = {
  JNE: { local: 12000, intercity: 25000 },
  "J&T Express": { local: 11000, intercity: 24000 },
  SiCepat: { local: 10000, intercity: 23000 },
  Anteraja: { local: 9000, intercity: 22000 },
  "Pos Indonesia": { local: 8000, intercity: 20000 },
  "Kurir toko": { local: 7000, intercity: 18000 },
  "Ojek online": { local: 15000, intercity: 30000 },
};
const WILAYAH_API = "https://www.emsifa.com/api-wilayah-indonesia/api";

const AUTH_SESSION_KEY = "tocoffee_auth_session";
const STORE_NAME_OVERRIDES_KEY = "tocoffee_store_name_overrides";
const VALID_PAGES = ["home", "flash-sale", "products", "live-video", "short", "feedback", "seller-studio", "seller-feedback"];

function getStoreProfileOverride(email) {
  if (!email) return null;
  try {
    const raw = localStorage.getItem(STORE_NAME_OVERRIDES_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw);
    const val = map?.[email.toLowerCase()];
    if (!val) return null;
    if (typeof val === "string") return { storeName: val, address: "" };
    return { storeName: val.storeName || "", address: val.address || "" };
  } catch {
    return null;
  }
}

function saveStoreProfileOverride(email, profile) {
  if (!email) return;
  try {
    const raw = localStorage.getItem(STORE_NAME_OVERRIDES_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[email.toLowerCase()] = {
      storeName: profile.storeName || "",
      address: profile.address || "",
    };
    localStorage.setItem(STORE_NAME_OVERRIDES_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

function getSavedAuthUser() {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.email ? parsed : null;
  } catch {
    return null;
  }
}

function getPageFromHash() {
  const hash = window.location.hash.replace(/^#\/?/, "");
  return VALID_PAGES.includes(hash) ? hash : "home";
}

export default function App() {
  // Sesi Login User
  const [authUser, setAuthUser] = useState(getSavedAuthUser);
  const [sellerStore, setSellerStore] = useState(null);
  const [sellerLookupDone, setSellerLookupDone] = useState(false);
  const [storeNameInput, setStoreNameInput] = useState("");
  const [storeProvince, setStoreProvince] = useState("");
  const [storeCity, setStoreCity] = useState("");
  const [storeProvinces, setStoreProvinces] = useState([]);
  const [storeCities, setStoreCities] = useState([]);
  const [storeDistricts, setStoreDistricts] = useState([]);
  const [storeVillages, setStoreVillages] = useState([]);
  const [storeDistrict, setStoreDistrict] = useState("");
  const [storeVillage, setStoreVillage] = useState("");
  const [storePostalCode, setStorePostalCode] = useState("");
  const [locationLoading, setLocationLoading] = useState(false);
  const [provinceLoadFailed, setProvinceLoadFailed] = useState(false);
  const [cityLoadFailed, setCityLoadFailed] = useState(false);
  const [districtLoadFailed, setDistrictLoadFailed] = useState(false);
  const [villageLoadFailed, setVillageLoadFailed] = useState(false);
  const [storeCategory, setStoreCategory] = useState("");
  const [storePayments, setStorePayments] = useState([]);
  const [storeCouriers, setStoreCouriers] = useState([]);
  const [storeLoading, setStoreLoading] = useState(false);
  const [storeError, setStoreError] = useState("");
  const [storeSuccess, setStoreSuccess] = useState("");
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);

  // Navigasi Multi-Page & Modal
  const [activePage, setActivePage] = useState(getPageFromHash);
  const [isUserDrawerOpen, setIsUserDrawerOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [isAiChatOpen, setIsAiChatOpen] = useState(false);
  const [isStudioOpen, setIsStudioOpen] = useState(false);
  const [studioTab, setStudioTab] = useState("live");
  const [flashSaleRefreshKey, setFlashSaleRefreshKey] = useState(0);
  const [liveVideoRefreshKey, setLiveVideoRefreshKey] = useState(0);
  const [productsRefreshKey, setProductsRefreshKey] = useState(0);
  const [catalogItems, setCatalogItems] = useState(SAMPLE_PRODUCTS);
  const [showFlashSale, setShowFlashSale] = useState(true);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("toco_theme") === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  });
  useLayoutEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("toco_theme", theme);
    } catch {
      // ignore
    }
  }, [theme]);
  const renderThemeToggle = () => (
    <button
      type="button"
      className="btn-outline"
      onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
      aria-pressed={theme === "dark"}
      title={theme === "dark" ? (lang === "en" ? "Light Mode" : "Mode Terang") : (lang === "en" ? "Dark Mode" : "Mode Gelap")}
      aria-label={theme === "dark" ? "Light Mode" : "Dark Mode"}
    >
      {theme === "dark" ? (lang === "en" ? "☀️ Light" : "☀️ Terang") : (lang === "en" ? "🌙 Dark" : "🌙 Gelap")}
    </button>
  );
  const { lang, toggleLang, t } = useLang();

  const triggerSyncAll = (includeLive = true) => {
    setProductsRefreshKey((k) => k + 1);
    setFlashSaleRefreshKey((k) => k + 1);
    if (includeLive) {
      setLiveVideoRefreshKey((k) => k + 1);
    }
  };

  // Muat katalog beranda dari backend.
  useEffect(() => {
    let active = true;
    api
      .getProducts("")
      .then((prods) => {
        if (!active || !Array.isArray(prods)) return;
        const backendProducts = prods.map((p) => ({
            id: p.id,
            name: p.title,
            category: p.category || "Makanan & Minuman",
            price: typeof p.price === "number" ? p.price : null,
            priceLabel: typeof p.price === "number" ? formatRupiah(p.price) : "Tidak tertera",
            originalPrice: null,
            discountLabel: "",
            soldNumber: null,
            soldCount: `Stok ${p.stock ?? 0}`,
            stockNote: p.stock <= 5 ? `Sisa ${p.stock}` : "Produk Seller",
            thumbBg: "#fff3d1",
            thumbLabel: (p.title || "PROD").slice(0, 4).toUpperCase(),
            desc: p.description || "Produk pilihan dari seller marketplace.",
            ratingAvg: p.ratingAvg || 0,
            reviewCount: p.reviewCount || 0,
            sellerRatingAvg: p.sellerRatingAvg || 0,
            sellerReviewCount: p.sellerReviewCount || 0,
            isTrustedStore: Boolean(p.isTrustedStore),
            storeName: p.seller?.storeName || "toco market",
            storeAddress: p.seller?.storeAddress || "",
            sellerId: p.sellerId,
          }));
        setCatalogItems([...SAMPLE_PRODUCTS, ...backendProducts]);
      })
      .catch(() => {
        if (active) setCatalogItems(SAMPLE_PRODUCTS);
      });
    return () => {
      active = false;
    };
  }, [productsRefreshKey]);

  // Auto-refresh saat kembali ke tab browser atau polling berkala (8 detik)
  useEffect(() => {
    if (!authUser) return undefined;
    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        triggerSyncAll(activePage !== "live-video");
      }
    };
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        triggerSyncAll(activePage !== "live-video");
      }
    }, 8000);

    return () => {
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
      clearInterval(interval);
    };
  }, [authUser, activePage]);

  useEffect(() => {
    if (!authUser?.email) {
      setSellerStore(null);
      setSellerLookupDone(true);
      return;
    }
    let active = true;
    setSellerLookupDone(false);
    setSellerStore(null);
    api
      .getSellers()
      .then((sellers) => {
        const found = sellers.find((seller) => seller.email?.toLowerCase() === authUser.email.toLowerCase());
        if (active && found) {
          const override = getStoreProfileOverride(authUser.email);
          let setupAddress = "";
          try {
            const rawSetup = localStorage.getItem(`toco_store_setup_${authUser.email.toLowerCase()}`);
            if (rawSetup) {
              const s = JSON.parse(rawSetup);
              setupAddress = [s.village, s.district, s.city, s.province, s.postalCode]
                .filter(Boolean)
                .join(", ");
            }
          } catch {
            // ignore
          }
          const finalAddress = found.storeAddress || override?.address || setupAddress || "";
          if (!found.storeAddress && finalAddress) {
            api.updateSeller(found.id, { storeAddress: finalAddress }).catch(() => {});
          }
          const resolvedStore = {
            ...found,
            storeName: override?.storeName || found.storeName,
            storeAddress: finalAddress,
            address: finalAddress,
          };
          setSellerStore(resolvedStore);
          setActiveSellerId(found.id);
        }
      })
      .catch(() => {
        if (active) setSellerStore(null);
      })
      .finally(() => {
        if (active) setSellerLookupDone(true);
      });
    return () => {
      active = false;
    };
  }, [authUser?.email]);


  useEffect(() => {
    let active = true;
    fetch("https://www.emsifa.com/api-wilayah-indonesia/v2/provinces.json")
      .then((response) => { if (!response.ok) throw new Error("Gagal memuat provinsi"); return response.json(); })
      .then((payload) => { if (active) setStoreProvinces(Array.isArray(payload) ? payload : payload.data || []); })
      .catch(() => { if (active) { setStoreProvinces([]); setProvinceLoadFailed(true); } });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!storeProvince) { setStoreCities([]); setStoreCity(""); return undefined; }
    let active = true;
    setLocationLoading(true);
    setCityLoadFailed(false);
    setStoreCities([]);
    setStoreCity("");
    fetch(`https://www.emsifa.com/api-wilayah-indonesia/v2/regencies/${storeProvince}.json`)
      .then((response) => { if (!response.ok) throw new Error("Gagal memuat kota/kabupaten"); return response.json(); })
      .then((payload) => { if (active) setStoreCities(Array.isArray(payload) ? payload : payload.data || []); })
      .catch(() => { if (active) { setStoreCities([]); setCityLoadFailed(true); } })
      .finally(() => { if (active) setLocationLoading(false); });
    return () => { active = false; };
  }, [storeProvince]);

  useEffect(() => {
    if (!storeCity) { setStoreDistricts([]); setStoreDistrict(""); return undefined; }
    let active = true;
    setLocationLoading(true);
    setDistrictLoadFailed(false);
    setStoreDistricts([]);
    setStoreDistrict("");
    setStoreVillages([]);
    setStoreVillage("");
    fetch(`https://www.emsifa.com/api-wilayah-indonesia/v2/districts/${storeCity}.json`)
      .then((response) => { if (!response.ok) throw new Error("Gagal memuat kecamatan"); return response.json(); })
      .then((payload) => { if (active) setStoreDistricts(Array.isArray(payload) ? payload : payload.data || []); })
      .catch(() => { if (active) { setStoreDistricts([]); setDistrictLoadFailed(true); } })
      .finally(() => { if (active) setLocationLoading(false); });
    return () => { active = false; };
  }, [storeCity]);

  useEffect(() => {
    if (!storeDistrict) { setStoreVillages([]); setStoreVillage(""); return undefined; }
    let active = true;
    setLocationLoading(true);
    setVillageLoadFailed(false);
    setStoreVillages([]);
    setStoreVillage("");
    fetch(`https://www.emsifa.com/api-wilayah-indonesia/v2/villages/${storeDistrict}.json`)
      .then((response) => { if (!response.ok) throw new Error("Gagal memuat kelurahan"); return response.json(); })
      .then((payload) => { if (active) setStoreVillages(Array.isArray(payload) ? payload : payload.data || []); })
      .catch(() => { if (active) { setStoreVillages([]); setVillageLoadFailed(true); } })
      .finally(() => { if (active) setLocationLoading(false); });
    return () => { active = false; };
  }, [storeDistrict]);

  const createMyStore = async (rawNameOrEvent) => {
    let name = "";
    if (rawNameOrEvent && typeof rawNameOrEvent === "object" && typeof rawNameOrEvent.preventDefault === "function") {
      rawNameOrEvent.preventDefault();
      name = String(storeNameInput || "").trim();
    } else {
      name = String(rawNameOrEvent || "").trim();
    }
    if (!authUser || name.length < 2) return false;
    setStoreLoading(true);
    setStoreError("");
    setStoreSuccess("");
    try {
      const provinceName = storeProvinces.find((item) => item.id === storeProvince)?.name;
      const cityName = storeCities.find((item) => item.id === storeCity)?.name;
      const districtName = storeDistricts.find((item) => item.id === storeDistrict)?.name;
      const villageName = storeVillages.find((item) => item.id === storeVillage)?.name;
      const postal = storeVillages.find((item) => item.id === storeVillage)?.postal_code || storePostalCode;
      const composedAddress = [villageName, districtName, cityName, provinceName, postal]
        .filter(Boolean)
        .join(", ");

      const store = await api.createSeller({
        name: authUser.username,
        storeName: name,
        storeAddress: composedAddress,
        email: authUser.email,
      });
      saveStoreProfileOverride(authUser.email, { storeName: store.storeName || name, address: store.storeAddress || composedAddress });
      try { localStorage.setItem(`toco_store_setup_${authUser.email.toLowerCase()}`, JSON.stringify({ province: provinceName, city: cityName, district: districtName, village: villageName, postalCode: postal, category: storeCategory, paymentMethods: storePayments, couriers: storeCouriers })); } catch {}
      setSellerStore(store);
      setActiveSellerId(store.id);
      setStoreSuccess(`Toko "${store.storeName || name}" berhasil dibuat dan aktif!`);
      triggerSyncAll(true);
      return true;
    } catch (error) {
      setStoreError(error.message || "Toko belum berhasil dibuat. Coba lagi.");
      return false;
    } finally {
      setStoreLoading(false);
    }
  };

  const updateMyStoreName = (rawName, rawAddress = "") => {
    const name = String(rawName || "").trim();
    const address = String(rawAddress || "").trim();
    if (!sellerStore || name.length < 2) return false;
    setStoreError("");
    saveStoreProfileOverride(authUser?.email, { storeName: name, address });
    setSellerStore((prev) => (prev ? { ...prev, storeName: name, storeAddress: address, address } : prev));
    api
      .updateSeller(sellerStore.id, { storeName: name, storeAddress: address })
      .then(() => triggerSyncAll(false))
      .catch(() => {});
    setStoreSuccess(`Informasi toko "${name}" berhasil diperbarui.`);
    return true;
  };

  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  // State Mode Default & Outlet
  const serviceMode = "takeaway";
  const [selectedOutlet, setSelectedOutlet] = useState(OUTLETS[0].id);
  const [activeCategory, setActiveCategory] = useState("Semua");
  const [sortBy, setSortBy] = useState("default");

  // State Modal Kustomisasi Item & Ulasan Produk
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [customSize, setCustomSize] = useState("Regular");
  const [customIce, setCustomIce] = useState("Less Ice");
  const [customSugar, setCustomSugar] = useState("Normal Sweet");
  const [itemNote, setItemNote] = useState("");
  const [productReviewData, setProductReviewData] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewNotice, setReviewNotice] = useState("");

  useEffect(() => {
    if (!selectedProduct?.id) {
      setProductReviewData(null);
      setReviewNotice("");
      return;
    }
    if (selectedProduct.isSample) {
      setProductReviewData(null);
      setReviewNotice("");
      return;
    }
    let active = true;
    api
      .getProductReviews(selectedProduct.id)
      .then((data) => {
        if (active) setProductReviewData(data);
      })
      .catch(() => {
        if (active) setProductReviewData(null);
      });
    return () => {
      active = false;
    };
  }, [selectedProduct?.id]);

  const handleSubmitProductReview = async (e) => {
    e.preventDefault();
    if (!selectedProduct?.id || selectedProduct.isSample || !reviewComment.trim()) return;
    setReviewSubmitting(true);
    setReviewNotice("");
    try {
      await api.createProductReview(selectedProduct.id, {
        reviewerName: authUser?.username || "Pembeli",
        rating: Number(reviewRating),
        comment: reviewComment.trim(),
      });
      const updated = await api.getProductReviews(selectedProduct.id);
      setProductReviewData(updated);
      setReviewComment("");
      setReviewRating(5);
      setReviewNotice(t("reviewSentSuccess"));
      triggerSyncAll(false);
    } catch (err) {
      setReviewNotice(err?.message || "Gagal mengirim rating.");
    } finally {
      setReviewSubmitting(false);
    }
  };

  // State Keranjang
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Detail Pengiriman / Pesan Antar
  const [deliveryMethod, setDeliveryMethod] = useState("ojek"); // "ojek" | "kurir" | "pickup"
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [shippingProvinces, setShippingProvinces] = useState([]);
  const [shippingCities, setShippingCities] = useState([]);
  const [shippingProvince, setShippingProvince] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [shippingCourier, setShippingCourier] = useState("JNE");
  const [shippingLocationLoading, setShippingLocationLoading] = useState(false);
  const [shippingLocationError, setShippingLocationError] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`${WILAYAH_API}/provinces.json`)
      .then((response) => {
        if (!response.ok) throw new Error("Daftar wilayah gagal dimuat.");
        return response.json();
      })
      .then((data) => { if (active) setShippingProvinces(Array.isArray(data) ? data : []); })
      .catch(() => { if (active) setShippingLocationError("Daftar provinsi gagal dimuat. Coba muat ulang halaman."); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!shippingProvince) {
      setShippingCities([]);
      setShippingCity("");
      return undefined;
    }
    let active = true;
    setShippingLocationLoading(true);
    setShippingLocationError("");
    setShippingCity("");
    fetch(`${WILAYAH_API}/regencies/${shippingProvince}.json`)
      .then((response) => {
        if (!response.ok) throw new Error("Daftar kota/kabupaten gagal dimuat.");
        return response.json();
      })
      .then((data) => { if (active) setShippingCities(Array.isArray(data) ? data : []); })
      .catch(() => { if (active) setShippingLocationError("Daftar kota/kabupaten gagal dimuat."); })
      .finally(() => { if (active) setShippingLocationLoading(false); });
    return () => { active = false; };
  }, [shippingProvince]);

  // Detail Khusus Skenario 2 (Nongkrong / WFC)
  const [tableNumber, setTableNumber] = useState("Meja 04 (Bar Window - Colokan)");
  const [wfcNeeds, setWfcNeeds] = useState(["Dekat Stopkontak", "Wi-Fi Kencang"]);

  // Payment & Tracking Status
  const [paymentMethod, setPaymentMethod] = useState("QRIS");
  const [copiedNumber, setCopiedNumber] = useState(false);
  const [pendingPayment, setPendingPayment] = useState(null);
  const [transferRefInput, setTransferRefInput] = useState("");
  const [transferNotice, setTransferNotice] = useState("");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [isPaymentSuccessOpen, setIsPaymentSuccessOpen] = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);

  // Auto-poll status pembayaran dari backend (hanya jadi PAID jika Seller sudah konfirmasi transfer masuk)
  useEffect(() => {
    if (!pendingPayment?.id || isPaymentSuccessOpen) return undefined;
    let active = true;
    const checkStatus = async () => {
      try {
        const res = await api.getOrderStatus(pendingPayment.id);
        if (!active) return;
        if (res.status === "PAID") {
          setIsPaymentSuccessOpen(true);
        } else if (res.status === "CANCELLED") {
          setPendingPayment(null);
          setTransferNotice("");
        }
      } catch {
        // Ignore transient network errors while waiting
      }
    };
    const timer = setInterval(checkStatus, 2500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [pendingPayment?.id, isPaymentSuccessOpen]);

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
    window.scrollTo({ top: 0, behavior: "smooth" });
    triggerSyncAll(target !== "live-video");
  };

  const openStudio = (tab = "live") => {
    setStudioTab(tab);
    setIsStudioOpen(true);
  };

  const openSellerStudioWindow = () => {
    const url = `${window.location.origin}${window.location.pathname}#/seller-studio`;
    const newWin = window.open(url, "_blank", "noopener,noreferrer");
    if (!newWin) {
      navigateTo("seller-studio");
    }
  };

  const handleAuthSuccess = (user) => {
    setAuthUser(user);
    try {
      localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(user));
    } catch {
      // ignore storage quota errors
    }
    setActiveOrder(null);
    setActivePage("home");
    window.location.hash = "#/home";
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const requestLogout = () => {
    setIsLogoutConfirmOpen(true);
  };

  const confirmLogout = () => {
    try {
      localStorage.removeItem(AUTH_SESSION_KEY);
    } catch {
      // ignore storage errors
    }
    setIsLogoutConfirmOpen(false);
    setAuthUser(null);
    setPendingPayment(null);
    setIsPaymentSuccessOpen(false);
    setActiveOrder(null);
    setIsAiChatOpen(false);
    setIsStudioOpen(false);
    setIsCartOpen(false);
    window.location.hash = "#/login";
  };

  const currentOutletObj = OUTLETS.find((o) => o.id === selectedOutlet) || OUTLETS[0];
  const quickKeywords = ["Rinso", "Impact", "Diversey", "Kahf", "Buku", "Fanta"];

  const categoryCounts = catalogItems.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + 1;
    return acc;
  }, {});

  const filteredMenu = catalogItems
    .filter((item) => {
      const matchCategory = activeCategory === "Semua" || item.category === activeCategory;
      const keyword = searchQuery.trim().toLowerCase();
      const matchSearch = !keyword || item.name.toLowerCase().includes(keyword) || item.desc.toLowerCase().includes(keyword) || item.category.toLowerCase().includes(keyword);
      return matchCategory && matchSearch;
    })
    .sort((a, b) => {
      if (sortBy === "terlaris") {
        return (b.soldNumber ?? -1) - (a.soldNumber ?? -1);
      }
      if (sortBy === "termurah") {
        if (a.price == null && b.price == null) return 0;
        if (a.price == null) return 1;
        if (b.price == null) return -1;
        return a.price - b.price;
      }
      if (sortBy === "termahal") {
        if (a.price == null && b.price == null) return 0;
        if (a.price == null) return 1;
        if (b.price == null) return -1;
        return b.price - a.price;
      }
      return 0;
    });

  const openCustomModal = (product) => {
    setSelectedProduct(product);
    setCustomSize("Regular");
    setCustomIce("Less Ice");
    setCustomSugar("Normal Sweet");
    setItemNote("");
  };

  const handleAddToCart = () => {
    if (!selectedProduct || selectedProduct.price == null) return;
    const isDrink = DRINK_CATEGORIES.has(selectedProduct.category);
    const extraPrice = isDrink && customSize === "Large" ? 4000 : 0;

    const newItem = {
      uid: Date.now(),
      id: selectedProduct.id,
      name: selectedProduct.name,
      unitPrice: selectedProduct.price + extraPrice,
      originalUnitPrice: selectedProduct.originalPrice ? selectedProduct.originalPrice + extraPrice : selectedProduct.price + extraPrice,
      qty: 1,
      options: isDrink ? `${customSize}, ${customIce}, ${customSugar}` : selectedProduct.category || "Produk Standar",
      note: itemNote.trim(),
    };

    setCart((prev) => [...prev, newItem]);
    setSelectedProduct(null);
  };

  const updateQty = (uid, delta) => {
    setCart((prev) => {
      const next = prev.map((item) => (item.uid === uid ? { ...item, qty: item.qty + delta } : item)).filter((item) => item.qty > 0);
      if (next.length === 0) {
        setIsCartOpen(false);
      }
      return next;
    });
  };

  const toggleWfcNeed = (need) => {
    setWfcNeeds((prev) => (prev.includes(need) ? prev.filter((n) => n !== need) : [...prev, need]));
  };

  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const shippingZone = shippingProvince === "36" ? "local" : "intercity";
  const shippingFee = serviceMode === "takeaway" && deliveryMethod !== "pickup" && shippingCity
    ? COURIER_RATES[deliveryMethod === "ojek" ? "Ojek online" : shippingCourier][shippingZone]
    : 0;
  const totalPrice = cartSubtotal + shippingFee;

  const DELIVERY_METHOD_LABELS = {
    ojek: "Diantar Ojek Online (Gojek / Grab)",
    kurir: "Kurir Toko / Express",
    pickup: "Ambil Sendiri di Toko",
  };
  const DELIVERY_ROUTE_ETA = {
    dekat: { label: "Jalur Dekat (< 2 km)", eta: "Estimasi ~10–15 menit" },
    sedang: { label: "Jalur Menengah (2–5 km)", eta: "Estimasi ~20–30 menit" },
    jauh: { label: "Jalur Jauh / Padat (5–10 km)", eta: "Estimasi ~35–50 menit" },
  };

  const handleCheckout = async () => {
    if (cart.length === 0 || checkoutLoading) return;
    if (serviceMode === "takeaway" && deliveryMethod !== "pickup" && !deliveryAddress.trim()) {
      window.alert("Mohon isi alamat pengantaran terlebih dahulu.");
      return;
    }
    if (serviceMode === "takeaway" && deliveryMethod !== "pickup" && (!shippingProvince || !shippingCity)) {
      window.alert("Pilih provinsi dan kota/kabupaten tujuan untuk menghitung ongkir.");
      return;
    }

    const grossTotal = cart.reduce((sum, item) => {
      const base = item.originalUnitPrice || item.unitPrice;
      return sum + base * item.qty;
    }, 0);
    const discountAmount = Math.max(0, grossTotal - cartSubtotal);

    let detailInfo = "";
    if (serviceMode === "takeaway") {
      if (deliveryMethod === "pickup") {
        detailInfo = DELIVERY_METHOD_LABELS.pickup;
      } else {
        const provinceName = shippingProvinces.find((item) => item.id === shippingProvince)?.name;
        const cityName = shippingCities.find((item) => item.id === shippingCity)?.name;
        const courierName = deliveryMethod === "ojek" ? "Ojek online" : shippingCourier;
        detailInfo = `${DELIVERY_METHOD_LABELS[deliveryMethod]} • ${courierName} • Ongkir ${formatRupiah(shippingFee)} • ${cityName}, ${provinceName} • Tujuan: ${deliveryAddress.trim()}`;
      }
    } else {
      detailInfo = `${tableNumber} • ${wfcNeeds.length > 0 ? wfcNeeds.join(", ") : "Area Reguler"}`;
    }

    setIsPaymentSuccessOpen(false);
    setActiveOrder(null);
    setCheckoutLoading(true);
    try {
      const created = await api.createOrder({
        sellerId: sellerStore?.id || import.meta.env.VITE_SELLER_ID || "",
        buyerName: authUser?.username || "Pembeli",
        buyerEmail: authUser?.email || null,
        outletName: currentOutletObj.name,
        outletArea: currentOutletObj.area,
        detailInfo,
        paymentMethod,
        totalAmount: totalPrice,
        items: [...cart],
      });

      setPendingPayment({
        id: created.id,
        code: created.orderCode,
        mode: serviceMode,
        outletId: currentOutletObj.id,
        outletName: currentOutletObj.name,
        outletArea: currentOutletObj.area,
        items: [...cart],
        grossTotal,
        discountAmount,
        total: totalPrice,
        payment: paymentMethod,
        detailInfo,
        transferRef: null,
      });
      setTransferRefInput("");
      setTransferNotice("");
      setCopiedNumber(false);
      setIsCartOpen(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      window.alert(err?.message || "Gagal membuat pesanan pembayaran.");
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handleSubmitTransferProof = async (e) => {
    e.preventDefault();
    if (!pendingPayment?.id || !transferRefInput.trim()) return;
    try {
      const updated = await api.submitTransferProof(pendingPayment.id, transferRefInput.trim());
      setPendingPayment((prev) => (prev ? { ...prev, transferRef: updated.transferRef } : prev));
      setTransferNotice(
        "Info transfer terkirim! Pembayaran akan otomatis berhasil setelah dana masuk dikonfirmasi oleh Seller."
      );
      setTransferRefInput("");
    } catch (err) {
      window.alert(err?.message || "Gagal mengirim info transfer.");
    }
  };

  const handleCancelPendingPayment = async () => {
    if (pendingPayment?.id) {
      await api.cancelOrder(pendingPayment.id).catch(() => {});
    }
    setPendingPayment(null);
    setTransferNotice("");
    setIsPaymentSuccessOpen(false);
  };

  const handleClosePaymentSuccess = () => {
    if (!pendingPayment) return;
    setActiveOrder(pendingPayment);
    setPendingPayment(null);
    setIsPaymentSuccessOpen(false);
    setCart([]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Jika user belum login, tampilkan halaman Login / Register terlebih dahulu
  if (!authUser) {
    const initialAuthMode = window.location.hash === "#/register" ? "register" : "login";
    return (
      <AuthPage
        onAuthSuccess={handleAuthSuccess}
        initialMode={initialAuthMode}
        themeToggle={renderThemeToggle()}
      />
    );
  }

  if (!sellerStore) {
    if (!sellerLookupDone) {
      return ( 
        <main className="auth-shell">
          <section className="auth-card" style={{ maxWidth: 560, margin: "10vh auto" }}>
            <p>Memuat toko akun...</p>
          </section>
        </main>
      );
    }

    return (
      <main className="auth-shell">
        <section className="auth-card" style={{ maxWidth: 560, margin: "10vh auto" }}>
          <span className="auth-eyebrow">PERSIAPAN TOKO</span>
          <h2>Buat toko Anda terlebih dahulu</h2>
          <p>Dengan toko sendiri, produk dan sesi live Anda tercatat sebagai milik akun ini. AI juga dapat membandingkannya dengan toko lain.</p>
          {storeError && (
            <div className="auth-alert auth-alert-error" role="alert">
              {storeError}
            </div>
          )}
          <form className="auth-form" onSubmit={createMyStore}>
            <div className="auth-field">
              <label htmlFor="store-name">Nama toko</label>
              <input id="store-name" value={storeNameInput} onChange={(e) => setStoreNameInput(e.target.value)} placeholder="Contoh: Serba Ada Store" minLength={2} required />
            </div>
            <div className="auth-field">
            <label htmlFor="store-province">Provinsi</label>
            <select
              id="store-province" 
              value={storeProvince} 
              onChange={(e) => setStoreProvince(e.target.value)} required>
              <option value="">
                {provinceLoadFailed ? "Daftar provinsi gagal dimuat" : storeProvinces.length ? "Pilih provinsi" : "Memuat daftar provinsi..."}
              </option>
              {
                storeProvinces.map((province) => 
              <option key={province.id} value={province.id}>
                {province.name}
              </option>)
              }
            </select>
            </div>
            <div className="auth-field">
              <label htmlFor="store-city">Kota/Kabupaten</label>
              <select 
                id="store-city" 
                value={storeCity} 
                onChange={(e) => setStoreCity(e.target.value)} 
                disabled={!storeProvince || locationLoading} required>
                <option value="">
                  {locationLoading ? "Memuat kota/kabupaten..." : cityLoadFailed ? "Daftar kota/kabupaten gagal dimuat" : "Pilih kota/kabupaten"}
                </option>
                {storeCities.map((city) => 
              <option key={city.id} value={city.id}>
                {city.name}
              </option>)}
            </select>
            </div>
        <div className="auth-field">
          <label htmlFor="store-district">Kecamatan</label>
          <select 
            id="store-district" 
            value={storeDistrict} 
            onChange={(e) => setStoreDistrict(e.target.value)} 
            disabled={!storeCity || locationLoading} required>
            <option value="">
              {locationLoading && storeCity ? "Memuat kecamatan..." : districtLoadFailed ? "Daftar kecamatan gagal dimuat" : "Pilih kecamatan"}
            </option>{storeDistricts.map((district) => <option key={district.id} value={district.id}>{district.name}</option>)}</select></div>
        <div className="auth-field">
          <label htmlFor="store-village">Kelurahan/Desa</label>
          <select 
            id="store-village" 
            value={storeVillage} 
            onChange={(e) => { setStoreVillage(e.target.value); setStorePostalCode(""); }} 
            disabled={!storeDistrict || locationLoading} required>
            <option value="">
              {locationLoading && storeDistrict ? "Memuat kelurahan/desa..." : villageLoadFailed ? "Daftar kelurahan/desa gagal dimuat" : "Pilih kelurahan/desa"}
            </option>
            {
              storeVillages.map((village) => 
            <option key={village.id} value={village.id}>
              {village.name}
            </option>)}
          </select>
        </div>
        <div className="auth-field">
          <label htmlFor="store-postal-code">Kode pos</label>
          <input 
            id="store-postal-code" 
            inputMode="numeric" 
            maxLength={5} 
            value={storeVillages.find((village) => village.id === storeVillage)?.postal_code || storePostalCode} 
            onChange={(e) => setStorePostalCode(e.target.value.replace(/\D/g, "").slice(0, 5))} 
            placeholder="Terisi otomatis setelah kelurahan dipilih" required 
          />
        </div>
        <div className="auth-field">
          <label htmlFor="store-category">Apa yang ingin dijual?</label>
          <select 
            id="store-category" 
            value={storeCategory} 
            onChange={(e) => setStoreCategory(e.target.value)} required>
            <option value="">Pilih kategori</option>
              {[...CATEGORY_CARDS.filter((category) => category.id !== "Semua").map((category) => category.label), "Pakaian & Aksesori", "Elektronik & Gadget", "Olahraga & Outdoor", "Kendaraan & Aksesori"].map((category) => 
            <option 
              key={category} 
              value={category}>
              {category}
            </option>)}
            <option value="Lainnya">Lainnya</option>
          </select>
        </div>
        <fieldset className="auth-field">
          <legend>Metode pembayaran yang diterima</legend>
          <div className="option-row">{["Transfer Bank", "QRIS", "E-Wallet", "COD"].map((method) => 
            <label key={method} className="opt-btn">
              <input type="checkbox" checked={storePayments.includes(method)} onChange={(e) => setStorePayments((current) => e.target.checked ? [...current, method] : current.filter((item) => item !== method))} /> {method}
            </label>)}
          </div>
        </fieldset>
        <fieldset className="auth-field">
          <legend>Kurir yang digunakan</legend>
          <div className="option-row">{["JNE", "J&T Express", "SiCepat", "Anteraja", "Pos Indonesia", "Kurir toko"].map((courier) => 
            <label key={courier} className="opt-btn">
              <input type="checkbox" checked={storeCouriers.includes(courier)} onChange={(e) => setStoreCouriers((current) => e.target.checked ? [...current, courier] : current.filter((item) => item !== courier))} /> {courier}
            </label>)}
          </div>
        </fieldset>
        <button className="auth-submit-btn" disabled={storeLoading}>
          {storeLoading ? "Membuat toko..." : "Buat toko dan lanjutkan"}
        </button>
      </form>
      <p className="muted">Anda bisa mulai menambahkan produk, video, dan sesi live setelah toko dibuat.</p>
    </section>
    </main>
  )}

  // Halaman Pembayaran QR sebelum Status Pesanan
  if (pendingPayment) {
    return (
      <div className="app-shell">
        <header className="top-bar">
          <div className="top-bar-inner">
            <div className="top-bar-row">
              <div className="header-left">
                <div className="brand">
                  <div className="brand-logo-row">
                    <span className="toco-brand-badge">toco</span>
                    <span className="brand-title">toco market</span>
                  </div>
                  <span className="brand-sub">Pembayaran {pendingPayment.payment}</span>
                </div>
              </div>

              <div className="top-bar-actions">
                {renderThemeToggle()}
                <button
                  type="button"
                  className="btn-outline"
                  onClick={handleCancelPendingPayment}
                >
                  ← Kembali
                </button>
              </div>
            </div>
          </div>
        </header>

        <div className="page-container">
          <main className="tracking-container">
            <div className="tracking-card qr-payment-card">
              <span className="mode-pill">Pembayaran {pendingPayment.payment}</span>
              <p className="outlet-label">
                {pendingPayment.outletName} • {pendingPayment.outletArea}
              </p>
              <p className="muted" style={{ fontSize: "12.5px", marginTop: "4px" }}>
                {pendingPayment.detailInfo}
              </p>
              <h1 className="qr-payment-amount">{formatRupiah(pendingPayment.total)}</h1>
              <p className="qr-payment-code">Kode Pesanan: {pendingPayment.code}</p>

              {pendingPayment.payment === "QRIS" ? (
                <div className="qr-code-frame" aria-label="Kode QR pembayaran QRIS">
                <svg className="qr-code-svg" viewBox="0 0 29 29" role="img" aria-label="QR Code QRIS toco market">
                  <rect width="29" height="29" fill="#ffffff" />
                  {/* Top-left finder */}
                  <rect x="1" y="1" width="7" height="7" fill="#111827" />
                  <rect x="2" y="2" width="5" height="5" fill="#ffffff" />
                  <rect x="3" y="3" width="3" height="3" fill="#111827" />
                  {/* Top-right finder */}
                  <rect x="21" y="1" width="7" height="7" fill="#111827" />
                  <rect x="22" y="2" width="5" height="5" fill="#ffffff" />
                  <rect x="23" y="3" width="3" height="3" fill="#111827" />
                  {/* Bottom-left finder */}
                  <rect x="1" y="21" width="7" height="7" fill="#111827" />
                  <rect x="2" y="22" width="5" height="5" fill="#ffffff" />
                  <rect x="3" y="23" width="3" height="3" fill="#111827" />
                  {/* Data modules */}
                  <rect x="10" y="2" width="2" height="2" fill="#111827" />
                  <rect x="14" y="1" width="1" height="3" fill="#111827" />
                  <rect x="17" y="2" width="2" height="2" fill="#111827" />
                  <rect x="10" y="6" width="3" height="1" fill="#111827" />
                  <rect x="15" y="5" width="2" height="3" fill="#111827" />
                  <rect x="18" y="6" width="1" height="2" fill="#111827" />
                  <rect x="2" y="10" width="2" height="2" fill="#111827" />
                  <rect x="6" y="10" width="2" height="3" fill="#111827" />
                  <rect x="10" y="10" width="2" height="2" fill="#111827" />
                  <rect x="13" y="9" width="3" height="3" fill="#111827" />
                  <rect x="18" y="10" width="2" height="2" fill="#111827" />
                  <rect x="22" y="10" width="3" height="1" fill="#111827" />
                  <rect x="26" y="10" width="2" height="3" fill="#111827" />
                  <rect x="1" y="14" width="3" height="1" fill="#111827" />
                  <rect x="5" y="15" width="2" height="2" fill="#111827" />
                  <rect x="9" y="14" width="2" height="3" fill="#111827" />
                  <rect x="13" y="14" width="3" height="3" fill="#111827" />
                  <rect x="17" y="13" width="2" height="2" fill="#111827" />
                  <rect x="21" y="14" width="2" height="3" fill="#111827" />
                  <rect x="25" y="15" width="2" height="2" fill="#111827" />
                  <rect x="2" y="18" width="2" height="1" fill="#111827" />
                  <rect x="6" y="18" width="3" height="2" fill="#111827" />
                  <rect x="11" y="18" width="2" height="2" fill="#111827" />
                  <rect x="15" y="18" width="3" height="2" fill="#111827" />
                  <rect x="20" y="18" width="2" height="2" fill="#111827" />
                  <rect x="24" y="19" width="3" height="2" fill="#111827" />
                  <rect x="10" y="22" width="2" height="2" fill="#111827" />
                  <rect x="14" y="21" width="2" height="3" fill="#111827" />
                  <rect x="18" y="22" width="3" height="2" fill="#111827" />
                  <rect x="22" y="23" width="2" height="2" fill="#111827" />
                  <rect x="26" y="22" width="2" height="3" fill="#111827" />
                  <rect x="10" y="26" width="3" height="2" fill="#111827" />
                  <rect x="15" y="26" width="2" height="2" fill="#111827" />
                  <rect x="19" y="26" width="2" height="1" fill="#111827" />
                  <rect x="23" y="26" width="4" height="2" fill="#111827" />
                </svg>
                <span className="qr-code-caption">Scan QRIS menggunakan e-wallet atau mobile banking</span>
              </div>
              ) : (
                <div
                  className="qr-code-frame"
                  style={{ padding: "16px", background: "#fffbeb", border: "1.5px solid #facc15", borderRadius: "14px" }}
                >
                  <strong style={{ fontSize: "14px", color: "#111827" }}>
                    Transfer ke {pendingPayment.payment} Tujuan
                  </strong>
                  <div
                    style={{
                      fontSize: "22px",
                      fontWeight: 800,
                      letterSpacing: "1px",
                      color: "#111827",
                      margin: "6px 0",
                    }}
                  >
                    085730426710
                  </div>
                  <small style={{ color: "#4b5563", marginBottom: "8px" }}>
                    a.n. {pendingPayment.outletName} • Nominal pas: {formatRupiah(pendingPayment.total)}
                  </small>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => {
                      navigator.clipboard?.writeText("085730426710");
                      setCopiedNumber(true);
                      setTimeout(() => setCopiedNumber(false), 2000);
                    }}
                  >
                    {copiedNumber ? "✓ Nomor Disalin" : "📋 Salin Nomor 085730426710"}
                  </button>
                </div>
              )}

              <div className="order-receipt">
                <h3>Ringkasan Item ({pendingPayment.items.reduce((s, i) => s + i.qty, 0)} item)</h3>
                {pendingPayment.items.map((item) => (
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
              </div>

              <div className="qr-payment-actions">
                <div className="studio-alert" style={{ background: "#fffbeb", color: "#92400e", border: "1px solid #fde68a", textAlign: "left" }}>
                  <strong>⏳ Menunggu Transfer &amp; Verifikasi Dana Masuk</strong>
                  <p style={{ fontSize: "12.5px", margin: "4px 0 0" }}>
                    Kode Pesanan: <code>{pendingPayment.code}</code> • Pembayaran akan otomatis berhasil setelah transfer Anda masuk dan dikonfirmasi oleh Seller.
                  </p>
                  {pendingPayment.transferRef && (
                    <p style={{ fontSize: "12px", margin: "4px 0 0" }}>
                      Bukti/Ref terkirim: <b>{pendingPayment.transferRef}</b>
                    </p>
                  )}
                </div>

                <form onSubmit={handleSubmitTransferProof} style={{ display: "flex", gap: "8px", width: "100%" }}>
                  <input
                    type="text"
                    placeholder="Isi nama pengirim / no. ref transfer setelah bayar..."
                    value={transferRefInput}
                    onChange={(e) => setTransferRefInput(e.target.value)}
                    required
                    style={{ flex: 1, padding: "9px 12px", borderRadius: "10px", border: "1px solid #d1d5db", fontSize: "13px" }}
                  />
                  <button type="submit" className="btn-primary" style={{ whiteSpace: "nowrap" }}>
                    Kirim Bukti
                  </button>
                </form>

                {transferNotice && (
                  <div className="studio-alert success" style={{ width: "100%" }}>
                    {transferNotice}
                  </div>
                )}

                <button
                  type="button"
                  className="btn-outline full-width"
                  onClick={handleCancelPendingPayment}
                >
                  Batalkan Pembayaran
                </button>
              </div>
            </div>
          </main>
        </div>

        {isPaymentSuccessOpen && (
          <div className="modal-backdrop" onClick={handleClosePaymentSuccess}>
            <div className="modal-box payment-success-modal" role="alertdialog" aria-modal="true" aria-labelledby="payment-success-title" aria-describedby="payment-success-desc" onClick={(e) => e.stopPropagation()}>
              <div className="payment-success-icon" aria-hidden="true">
                ✓
              </div>
              <h3 id="payment-success-title">Pembayaran berhasil</h3>
              <p id="payment-success-desc">
                Transaksi sebesar <strong>{formatRupiah(pendingPayment.total)}</strong> untuk pesanan <strong>{pendingPayment.code}</strong> telah terkonfirmasi.
              </p>
              <button type="button" className="btn-primary full-width" onClick={handleClosePaymentSuccess}>
                OK
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Halaman Pelacakan Pesanan (Step Akhir Skenario 1 & 2)
  if (activeOrder) {
    return (
      <div className="app-shell">
        <header className="top-bar">
          <div className="top-bar-inner">
            <div className="top-bar-row">
              <div className="header-left">
                <div className="brand">
                  <div className="brand-logo-row">
                    <span className="toco-brand-badge">toco</span>
                    <span className="brand-title">toco market</span>
                  </div>
                  <span className="brand-sub">BSD &amp; Cisauk • Status Pesanan</span>
                </div>
              </div>

              <div className="top-bar-actions">
                <button type="button" className="btn-outline" onClick={() => setActiveOrder(null)}>
                  Pesan Lagi
                </button>
              </div>
            </div>
          </div>
        </header>

        <div className="page-container">
          <main className="tracking-container">
            <div className="tracking-card">
              <span className="mode-pill">{activeOrder.mode === "takeaway" ? "Skenario 1: Take Away Cepat" : "Skenario 2: Nongkrong / WFC"}</span>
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
                    <p>{activeOrder.mode === "takeaway" ? "Tunjukkan kode di atas tanpa perlu antre" : "Selamat berbelanja atau berjualan di toco market"}</p>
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

              <button
                type="button"
                className="btn-primary full-width tracking-done-btn"
                onClick={() => {
                  setActiveOrder(null);
                  setActivePage("home");
                  window.location.hash = "#/home";
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                Selesai
              </button>
            </div>
          </main>
        </div>
      </div>
    );
  }

  const isSellerWindow = SELLER_PAGES.has(activePage);

  return (
    <div className="app-shell">
      {/* Header Penuh Ujung ke Ujung Atas */}
      {isSellerWindow ? (
        <header className="top-bar seller-window-header">
          <div className="top-bar-inner">
            <div className="top-bar-row">
              <div className="header-left">
                <button type="button" className="hamburger-btn" aria-label="Buka menu akun user" onClick={() => setIsUserDrawerOpen(true)}>
                  ☰
                </button>
                <div className="brand">
                  <div className="brand-logo-row">
                    <span className="toco-brand-badge">toco</span>
                    <span className="brand-title">Seller Studio</span>
                  </div>
                </div>
              </div>

              <div className="top-bar-actions">
                {renderThemeToggle()}
                <button
                  type="button"
                  className="btn-outline"
                  onClick={toggleLang}
                  title="Switch Language (ID / ENG)"
                >
                  {lang === "id" ? "ID" : "ENG"}
                </button>
                <button
                  type="button"
                  className={`ai-nav-logo-btn ${isAiChatOpen ? "active" : ""}`}
                  aria-label="Buka chat Tocomin"
                  aria-expanded={isAiChatOpen}
                  onClick={() => setIsAiChatOpen((prev) => !prev)}
                  title="Tocomin, asisten toko"
                >
                  <span className="ai-logo-mark"><TocominLogo /></span>
                  <span>Tocomin</span>
                </button>
                <button type="button" className="btn-outline" onClick={() => navigateTo("home")}>
                  {t("backHome")}
                </button>
              </div>
            </div>

            <nav className="toco-quick-nav" aria-label="Navigasi Seller Studio">
              <div className="toco-quick-nav-links">
                <button type="button" className={activePage === "seller-studio" ? "active" : ""} onClick={() => navigateTo("seller-studio")}>
                  {t("navMyStore")}
                </button>
                <button type="button" className={activePage === "products" ? "active" : ""} onClick={() => navigateTo("products")}>
                  {t("navProducts")}
                </button>
                <button type="button" className={activePage === "live-video" ? "active" : ""} onClick={() => navigateTo("live-video")}>
                  {t("navLiveVideo")}
                </button>
                <button type="button" className={activePage === "seller-feedback" ? "active" : ""} onClick={() => navigateTo("seller-feedback")}>
                  {t("navFeedback")}
                </button>
              </div>
            </nav>
          </div>
        </header>
      ) : (
        <header className="top-bar">
          <div className="top-bar-inner">
            <div className="top-bar-row">
              <div className="header-left">
                <button type="button" className="hamburger-btn" aria-label="Buka menu akun user" onClick={() => setIsUserDrawerOpen(true)}>
                  ☰
                </button>
                <div className="brand">
                  <div className="brand-logo-row">
                    <span className="toco-brand-badge">toco</span>
                    <span className="brand-title">toco market</span>
                  </div>
                  <span className="brand-sub">{t("brandSub")}</span>
                </div>
              </div>

              <div className="top-bar-search-slot">
                <div className="search-wrapper">
                  <div className="search-box">
                    <input
                      type="text"
                      className="search-input"
                      placeholder={t("searchPlaceholder")}
                      value={searchQuery}
                      onFocus={() => setIsSearchFocused(true)}
                      onBlur={() => setTimeout(() => setIsSearchFocused(false), 180)}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery ? (
                      <button type="button" className="search-action-btn" onClick={() => setSearchQuery("")}>
                        {t("clearBtn")}
                      </button>
                    ) : (
                      <span className="search-tag">{t("searchBtn")}</span>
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
              </div>

              <div className="top-bar-actions">
                {renderThemeToggle()}
                <button
                  type="button"
                  className="btn-outline"
                  onClick={toggleLang}
                  title="Switch Language (ID / ENG)"
                >
                  {lang === "id" ? "ID" : "ENG"}
                </button>
                <button type="button" className="studio-launch-btn" onClick={openSellerStudioWindow}>
                  Seller Studio
                </button>
              </div>
            </div>

            <nav className="toco-quick-nav" aria-label="Navigasi Marketplace">
              <div className="toco-quick-nav-links">
                <button type="button" className={activePage === "home" ? "active" : ""} onClick={() => navigateTo("home")}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 10.5 12 3l9 7.5" />
                    <path d="M5 9.5V20h14V9.5" />
                  </svg>
                  {t("navHome")}
                </button>
                <button type="button" className={activePage === "flash-sale" ? "active" : ""} onClick={() => navigateTo("flash-sale")}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                  </svg>
                  {t("navFlashSale")}
                </button>
                <button type="button" className={activePage === "short" ? "active" : ""} onClick={() => navigateTo("short")}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="6" y="2" width="12" height="20" rx="3" />
                    <polygon points="10 9 15 12 10 15 10 9" />
                  </svg>
                  {t("navShort")}
                </button>
                <button type="button" className={activePage === "feedback" ? "active" : ""} onClick={() => navigateTo("feedback")}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                  {t("navFeedback")}
                </button>
              </div>

              <div className="toco-quick-nav-right">
                <button type="button" className={`ai-nav-logo-btn ${isAiChatOpen ? "active" : ""}`} aria-label="Buka chat Tocomin" aria-expanded={isAiChatOpen} onClick={() => setIsAiChatOpen((prev) => !prev)} title="Tocomin, asisten toko">
                  <span className="ai-logo-mark"><TocominLogo /></span>
                  <span>Tocomin</span>
                </button>
              </div>
            </nav>
          </div>
        </header>
      )}

      {/* Konten Utama per Page di Bawah Navbar */}
      <div className="page-container">
        {!isSellerWindow && activePage !== "home" && (
          <div className="toco-page-bar">
            <button type="button" className="toco-btn-outline" onClick={() => navigateTo("home")}>
              {t("backHome")}
            </button>
            <span className="toco-page-crumb">
              {activePage === "flash-sale" && "Promo Flash Sale Aktif"}
              {activePage === "short" && "Halaman Short Video & Daftar Live"}
              {activePage === "feedback" && "Session Kotak Saran & Feedback"}
            </span>
          </div>
        )}

        {activePage === "home" && (
          <>
            <section className="toco-hero toco-yellow-hero">
              <div className="hero-content">
                <span className="hero-eyebrow">{t("heroEyebrow")}</span>
                <h1 className="hero-title">{t("heroTitle")}</h1>
                <p className="hero-sub">Marketplace • {currentOutletObj.area}</p>
                <div className="hero-pillars">
                  <button type="button" className="pillar-pill clickable" onClick={() => navigateTo("flash-sale")}>
                    {t("heroPromoBtn")}
                  </button>
                  <button type="button" className="pillar-pill clickable" onClick={() => navigateTo("short")}>
                    {t("heroShortBtn")}
                  </button>
                  <button type="button" className="pillar-pill clickable" onClick={() => navigateTo("products")}>
                    {t("heroProductsBtn")}
                  </button>
                  <button type="button" className="pillar-pill clickable" onClick={() => navigateTo("live-video")}>
                    {t("heroLiveBtn")}
                  </button>
                  <button type="button" className="pillar-pill clickable" onClick={() => setIsAiChatOpen(true)}>
                    Tocomin AI
                  </button>
                </div>
              </div>
            </section>

            {showFlashSale && <FlashSaleSection outlet={currentOutletObj} refreshKey={flashSaleRefreshKey} onSelectFlashItem={(flashItem) => openCustomModal(flashItem)} onBackToAll={() => setShowFlashSale(false)} />}

            <section className="category-section category-dropdown-section">
              <div className="category-dropdown-bar">
                <div className="category-dropdown-head">
                  <h2>{t("catTitle")}</h2>
                  <span className="catalog-count-pill">
                    {CATEGORY_CARDS.length - 1} {lang === "en" ? "Categories" : "Kategori"} • {catalogItems.length} {lang === "en" ? "Products" : "Produk"}
                  </span>
                </div>
                <div className="category-dropdown-control">
                  <select
                    className="category-dropdown-select"
                    aria-label={t("catTitle")}
                    value={activeCategory}
                    onChange={(e) => setActiveCategory(e.target.value)}
                  >
                    {CATEGORY_CARDS.map((cat) => {
                      const count = cat.id === "Semua" ? catalogItems.length : categoryCounts[cat.id] || 0;
                      return (
                        <option key={cat.id} value={cat.id}>
                          {cat.id === "Semua" ? t("allMenu") : cat.label} ({count})
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>
            </section>

            <section className="catalog-section">
              <div className="section-head catalog-head-bar">
                <div>
                  <h2>{activeCategory === "Semua" ? t("allMenu") : activeCategory}</h2>
                  <p className="catalog-subtitle">
                    {lang === "en"
                      ? `Showing ${filteredMenu.length} of ${catalogItems.length} products`
                      : `Menampilkan ${filteredMenu.length} dari ${catalogItems.length} produk`}
                    {searchQuery.trim() ? ` "${searchQuery.trim()}"` : ""}
                  </p>
                </div>
                <div className="catalog-controls">
                  <select className="catalog-sort-select" aria-label={t("sortDefault")} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                    <option value="default">{t("sortDefault")}</option>
                    <option value="terlaris">{t("sortPopular")}</option>
                    <option value="termurah">{t("sortPriceAsc")}</option>
                    <option value="termahal">{t("sortPriceDesc")}</option>
                  </select>
                  {activeCategory !== "Semua" && (
                    <button type="button" className="link-reset" onClick={() => setActiveCategory("Semua")}>
                      {t("seeAll")}
                    </button>
                  )}
                </div>
              </div>

              <main className="menu-grid">
                {filteredMenu.length === 0 ? (
                  <div className="empty-state">
                    <p>{t("emptySearch")}</p>
                  </div>
                ) : (
                  filteredMenu.map((item) => (
                    <article key={item.id} className="menu-card">
                      <div className="product-thumb" style={{ backgroundColor: item.thumbBg }}>
                        <span className="thumb-code">{item.thumbLabel}</span>
                        {item.stockNote && !item.isSample && <span className="stock-tag">{item.stockNote}</span>}
                        {item.isSample && <span className="sample-product-tag">Produk contoh</span>}
                        <span className="thumb-cat">{item.category}</span>
                      </div>

                      <div className="product-body">
                        <h3 className="menu-name" title={item.name}>
                          {item.name}
                        </h3>
                        <p className="menu-desc">{item.desc}</p>

                        <div className="price-row">
                          <span className={`menu-price ${item.price == null ? "menu-price-unlisted" : ""}`}>{item.price != null ? formatRupiah(item.price) : "Harga tidak tertera"}</span>
                        </div>

                        {item.originalPrice && (
                          <div className="discount-row">
                            <span className="menu-strike">{formatRupiah(item.originalPrice)}</span>
                            <span className="menu-discount">{item.discountLabel}</span>
                          </div>
                        )}

                        <div className="official-row">
                          {item.isSample
                            ? <span className="official-badge sample-store-badge">Contoh</span>
                            : item.isTrustedStore && <span className="official-badge">{t("trustedStore")}</span>}
                          <span className="store-name">
                            {item.storeName || "toco market"}
                            {item.sellerReviewCount > 0 ? ` • ★ ${item.sellerRatingAvg}` : ""}
                          </span>
                        </div>
                        {item.storeAddress && (
                          <div className="muted" style={{ fontSize: "11.5px", marginTop: "2px", lineHeight: 1.3 }}>
                            📍 {item.storeAddress}
                          </div>
                        )}

                        <div className="card-bottom-row">
                          <span className="sold-text">
                            {item.reviewCount > 0
                              ? `★ ${item.ratingAvg} (${item.reviewCount}) • ${item.soldCount}`
                              : item.soldCount}
                          </span>
                          <button type="button" className="btn-add" onClick={() => openCustomModal(item)}>
                            {item.price != null ? t("addBtn") : "Detail"}
                          </button>
                        </div>
                      </div>
                    </article>
                  ))
                )}
              </main>
            </section>
          </>
        )}

        {activePage === "flash-sale" && <FlashSaleSection outlet={currentOutletObj} refreshKey={flashSaleRefreshKey} onSelectFlashItem={(flashItem) => openCustomModal(flashItem)} onBackToAll={() => navigateTo("home")} />}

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
            currentUsername={authUser.username}
            onLiveSessionsChanged={() => setLiveVideoRefreshKey((key) => key + 1)}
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

        {activePage === "feedback" && <FeedbackSection />}

        {activePage === "seller-feedback" && <SellerFeedbackSection />}

        {activePage === "seller-studio" && (
          <SellerStudioPage
            authUser={authUser}
            sellerStore={sellerStore}
            sellerLookupDone={sellerLookupDone}
            storeLoading={storeLoading}
            storeError={storeError}
            storeSuccess={storeSuccess}
            onCreateStore={createMyStore}
            onUpdateStoreName={updateMyStoreName}
            onNavigate={navigateTo}
            onOpenQuickStudio={() => openStudio("live")}
            onOpenAiChat={() => setIsAiChatOpen(true)}
          />
        )}
      </div>

      <AiConsultationSection isOpen={isAiChatOpen} onClose={() => setIsAiChatOpen(false)} refreshKey={productsRefreshKey} />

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

      {/* Modal Kustomisasi Menu */}
      {selectedProduct && (
        <div className="modal-backdrop" onClick={() => setSelectedProduct(null)}>
          <div className="modal-box product-detail-modal" role="dialog" aria-modal="true" aria-labelledby="product-detail-title" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 id="product-detail-title">{selectedProduct.name}</h3>
              <button type="button" className="btn-close" onClick={() => setSelectedProduct(null)}>
                ×
              </button>
            </div>
            <p className="modal-desc">{selectedProduct.desc}</p>
            {selectedProduct.isSample && <p className="sample-product-note">Produk contoh untuk pratinjau kategori marketplace.</p>}

            <div className="product-meta-summary">
              <div>
                <span>Kategori</span>
                <strong>{selectedProduct.category}</strong>
              </div>
              <div>
                <span>Harga</span>
                <strong>{selectedProduct.price != null ? formatRupiah(selectedProduct.price) : "Tidak tertera"}</strong>
              </div>
              <div>
                <span>Jumlah Terjual</span>
                <strong>{selectedProduct.soldCount || "Tidak tertera"}</strong>
              </div>
            </div>

            {DRINK_CATEGORIES.has(selectedProduct.category) && (
              <>
                <div className="option-group">
                  <label>Ukuran Cup</label>
                  <div className="option-row">
                    {["Regular", "Large"].map((size) => (
                      <button type="button" key={size} className={`opt-btn ${customSize === size ? "selected" : ""}`} onClick={() => setCustomSize(size)}>
                        {size} {size === "Large" ? "(+Rp4.000)" : ""}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="option-group">
                  <label>Level Es</label>
                  <div className="option-row">
                    {["Normal Ice", "Less Ice", "No Ice"].map((ice) => (
                      <button type="button" key={ice} className={`opt-btn ${customIce === ice ? "selected" : ""}`} onClick={() => setCustomIce(ice)}>
                        {ice}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="option-group">
                  <label>Level Gula</label>
                  <div className="option-row">
                    {["Normal Sweet", "Less Sweet", "No Sugar"].map((sugar) => (
                      <button type="button" key={sugar} className={`opt-btn ${customSugar === sugar ? "selected" : ""}`} onClick={() => setCustomSugar(sugar)}>
                        {sugar}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {selectedProduct.price != null ? (
              <>
                <div className="option-group">
                  <label>Catatan untuk Penjual (Opsional)</label>
                  <input type="text" className="text-input" placeholder="Contoh: Tambah bubble wrap / kirim hari ini" value={itemNote} onChange={(e) => setItemNote(e.target.value)} />
                </div>

                <button type="button" className="btn-primary full-width" onClick={handleAddToCart}>
                  {t("addBtn")} • {formatRupiah(selectedProduct.price + (DRINK_CATEGORIES.has(selectedProduct.category) && customSize === "Large" ? 4000 : 0))}
                </button>
              </>
            ) : (
              <div className="auth-alert auth-alert-info" role="status">
                Harga produk ini belum tertera pada katalog. Silakan hubungi penjual atau tanyakan kepada <strong>Tocomin</strong> untuk informasi lebih lanjut.
              </div>
            )}

            {/* Rating & Komentar Produk + Kepercayaan Toko */}
            <div className="toco-product-reviews-box">
              <div className="toco-reviews-head">
                <div>
                  <strong>{t("reviewsTitle")}</strong>
                  {productReviewData && (
                    <>
                      <small className="muted" style={{ display: "block" }}>
                        {productReviewData.storeName} •{" "}
                        {productReviewData.isTrustedStore
                          ? `${t("trustedStore")} (★ ${productReviewData.sellerRatingAvg})`
                          : productReviewData.sellerReviewCount > 0
                            ? `★ ${productReviewData.sellerRatingAvg}`
                            : t("noRatingYet")}
                        {" • "}Produk: ★ {productReviewData.ratingAvg} ({productReviewData.reviewCount})
                      </small>
                      {(productReviewData.storeAddress || selectedProduct.storeAddress) && (
                        <small className="muted" style={{ display: "block", marginTop: "2px" }}>
                          📍 {lang === "en" ? "Store Address" : "Alamat Toko"}:{" "}
                          <b>{productReviewData.storeAddress || selectedProduct.storeAddress}</b>
                        </small>
                      )}
                    </>
                  )}
                </div>
              </div>

              {selectedProduct.isSample ? (
                <p className="sample-product-note">Ulasan tersedia untuk produk yang terdaftar di toko.</p>
              ) : <form className="toco-review-form" onSubmit={handleSubmitProductReview}>
                <strong style={{ fontSize: "13px" }}>{t("leaveReviewTitle")}</strong>
                <div className="toco-rating-row">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      className={`toco-star-btn ${reviewRating >= star ? "active" : ""}`}
                      onClick={() => setReviewRating(star)}
                    >
                      ★ {star}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  placeholder={t("commentPlaceholder")}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  required
                />
                <button type="submit" className="toco-btn-yellow" disabled={reviewSubmitting}>
                  {reviewSubmitting ? "..." : t("submitReviewBtn")}
                </button>
                {reviewNotice && <small style={{ color: "#166534", fontWeight: 600 }}>{reviewNotice}</small>}
              </form>}

              <div className="toco-review-list">
                {!productReviewData?.reviews?.length ? (
                  <small className="muted">{t("noReviewsYet")}</small>
                ) : (
                  productReviewData.reviews.slice(0, 5).map((rev) => (
                    <div key={rev.id} className="toco-review-item">
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                        <strong>{rev.reviewerName}</strong>
                        <span style={{ color: "#b45309", fontWeight: 700 }}>{"★".repeat(rev.rating)}</span>
                      </div>
                      <p style={{ margin: "2px 0 0", fontSize: "12.5px", color: "#374151" }}>{rev.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Checkout Keranjang */}
      {isCartOpen && cart.length > 0 && (
        <div className="modal-backdrop" onClick={() => setIsCartOpen(false)}>
          <div className="modal-box cart-checkout-modal" role="dialog" aria-modal="true" aria-labelledby="checkout-modal-title" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 id="checkout-modal-title">{t("checkoutTitle")}</h3>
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
              <>
                <div className="option-group">
                  <label>{t("deliveryLabel")}</label>
                  <div className="option-row">
                    {[
                      { id: "ojek", label: t("deliveryOjek") },
                      { id: "kurir", label: t("deliveryKurir") },
                      { id: "pickup", label: t("deliveryPickup") },
                    ].map((opt) => (
                      <button
                        type="button"
                        key={opt.id}
                        className={`opt-btn ${deliveryMethod === opt.id ? "selected" : ""}`}
                        onClick={() => setDeliveryMethod(opt.id)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {deliveryMethod !== "pickup" && (
                  <>
                    {deliveryMethod === "kurir" && (
                      <div className="option-group">
                        <label htmlFor="shipping-courier">Kurir</label>
                        <select id="shipping-courier" className="text-input" value={shippingCourier} onChange={(event) => setShippingCourier(event.target.value)}>
                          {Object.keys(COURIER_RATES).filter((courier) => courier !== "Ojek online").map((courier) => <option key={courier} value={courier}>{courier}</option>)}
                        </select>
                      </div>
                    )}

                    <div className="option-group">
                      <label htmlFor="shipping-province">Provinsi tujuan</label>
                      <select id="shipping-province" className="text-input" value={shippingProvince} onChange={(event) => setShippingProvince(event.target.value)} required>
                        <option value="">{shippingProvinces.length ? "Pilih provinsi" : "Memuat provinsi..."}</option>
                        {shippingProvinces.map((province) => <option key={province.id} value={province.id}>{province.name}</option>)}
                      </select>
                      <label htmlFor="shipping-city" style={{ display: "block", marginTop: 10 }}>Kota/kabupaten tujuan</label>
                      <select id="shipping-city" className="text-input" value={shippingCity} onChange={(event) => setShippingCity(event.target.value)} disabled={!shippingProvince || shippingLocationLoading} required>
                        <option value="">{shippingLocationLoading ? "Memuat kota/kabupaten..." : "Pilih kota/kabupaten"}</option>
                        {shippingCities.map((city) => <option key={city.id} value={city.id}>{city.name}</option>)}
                      </select>
                      {shippingLocationError && <small role="alert">{shippingLocationError}</small>}
                    </div>

                    <div className="option-group">
                      <label>{t("addressLabel")}</label>
                      <input
                        type="text"
                        className="text-input"
                        placeholder={t("addressPlaceholder")}
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                      />
                    </div>
                    <div className="option-group">
                      <strong>Ongkir: {formatRupiah(shippingFee)}</strong>
                      <small>Estimasi tarif {shippingZone === "local" ? "wilayah Banten" : "antarprovinsi"}; ongkir diperbarui sesuai kurir.</small>
                    </div>
                  </>
                )}
              </>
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
                      <button type="button" key={need} className={`opt-btn ${wfcNeeds.includes(need) ? "selected" : ""}`} onClick={() => toggleWfcNeed(need)}>
                        {need}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <div className="option-group">
              <label>{t("paymentLabel")}</label>
              <div className="option-row">
                {["QRIS", "GoPay", "DANA", "OVO", "ShopeePay", "Transfer Bank"].map((method) => (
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
              {paymentMethod !== "QRIS" && (
                <small className="muted" style={{ display: "block", marginTop: "6px" }}>
                  {lang === "en"
                    ? `Destination ${paymentMethod} number: 085730426710 (auto-confirmed once Seller verifies transfer).`
                    : `Nomor tujuan ${paymentMethod}: 085730426710 (konfirmasi otomatis setelah dana masuk diverifikasi Seller).`}
                </small>
              )}
            </div>

            <div className="checkout-total-box">
              <span>Subtotal produk</span>
              <strong>{formatRupiah(cartSubtotal)}</strong>
            </div>
            {deliveryMethod !== "pickup" && (
              <div className="checkout-total-box">
                <span>Ongkir {deliveryMethod === "ojek" ? "Ojek online" : shippingCourier}</span>
                <strong>{formatRupiah(shippingFee)}</strong>
              </div>
            )}
            <div className="checkout-total-box">
              <span>{t("totalLabel")}</span>
              <strong>{formatRupiah(totalPrice)}</strong>
            </div>

            <button type="button" className="btn-primary full-width" onClick={handleCheckout} disabled={checkoutLoading}>
              {checkoutLoading ? t("creatingOrder") : `${t("payNowBtn")} ${paymentMethod} • ${formatRupiah(totalPrice)}`}
            </button>
          </div>
        </div>
      )}

      {/* Navigasi Garis 3 Kiri (Akun User) */}
      {isUserDrawerOpen && (
        <div className="drawer-backdrop" onClick={() => setIsUserDrawerOpen(false)}>
          <aside className="drawer-panel user-drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <strong>Menu Akun</strong>
              <button type="button" className="btn-close" aria-label="Tutup menu akun" onClick={() => setIsUserDrawerOpen(false)}>
                ×
              </button>
            </div>

            <div className="user-drawer-profile">
              <span className="user-drawer-avatar" aria-hidden="true">
                {(authUser.username || authUser.email || "U").slice(0, 1).toUpperCase()}
              </span>
              <div className="user-drawer-meta">
                <strong>{authUser.username}</strong>
                <small>{authUser.email}</small>
              </div>
            </div>

            <div className="drawer-section">
              <button
                type="button"
                className="drawer-item"
                onClick={() => {
                  setIsUserDrawerOpen(false);
                  setIsAccountModalOpen(true);
                }}
              >
                Akun User ({authUser.username})
              </button>
              <button
                type="button"
                className="drawer-item user-drawer-logout"
                onClick={() => {
                  setIsUserDrawerOpen(false);
                  requestLogout();
                }}
              >
                Keluar (Logout)
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Modal Detail Akun User */}
      {isAccountModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsAccountModalOpen(false)}>
          <div className="modal-box logout-confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Akun User</h3>
              <button type="button" className="btn-close" aria-label="Tutup info akun" onClick={() => setIsAccountModalOpen(false)}>
                ×
              </button>
            </div>
            <div className="account-info-list">
              <div>
                <span>Username</span>
                <strong>{authUser.username}</strong>
              </div>
              <div>
                <span>Alamat E-mail</span>
                <strong>{authUser.email}</strong>
              </div>
              <div>
                <span>Status Toko</span>
                <strong>{sellerStore ? sellerStore.storeName || sellerStore.name : "Belum membuat toko"}</strong>
              </div>
            </div>
            <div className="logout-confirm-actions">
              <button type="button" className="btn-outline" onClick={() => setIsAccountModalOpen(false)}>
                Tutup
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => {
                  setIsAccountModalOpen(false);
                  requestLogout();
                }}
              >
                Keluar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Logout */}
      {isLogoutConfirmOpen && (
        <div className="modal-backdrop" onClick={() => setIsLogoutConfirmOpen(false)}>
          <div className="modal-box logout-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="logout-confirm-title" aria-describedby="logout-confirm-desc" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 id="logout-confirm-title">Konfirmasi Logout</h3>
              <button type="button" className="btn-close" aria-label="Tutup konfirmasi logout" onClick={() => setIsLogoutConfirmOpen(false)}>
                ×
              </button>
            </div>
            <p id="logout-confirm-desc" className="logout-confirm-text">
              Apakah Anda yakin ingin logout dari akun <strong>{authUser.username}</strong>?
            </p>
            <div className="logout-confirm-actions">
              <button type="button" className="btn-outline" onClick={() => setIsLogoutConfirmOpen(false)}>
                Batal
              </button>
              <button type="button" className="btn-danger" onClick={confirmLogout}>
                Ya, Logout
              </button>
            </div>
          </div>
        </div>
      )}

      <SellerStudioModal isOpen={isStudioOpen} initialTab={studioTab} onClose={() => setIsStudioOpen(false)} onFlashSaleChanged={() => setFlashSaleRefreshKey((k) => k + 1)} onLiveVideoChanged={() => setLiveVideoRefreshKey((k) => k + 1)} />
    </div>
  );
}
