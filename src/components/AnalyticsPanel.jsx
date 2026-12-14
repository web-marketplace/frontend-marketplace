import { useState } from "react";

const formatRupiah = (num) => "Rp" + num.toLocaleString("id-ID");

// Data dasar pengunjung & penjualan per outlet (area BSD & Cisauk)
const BASE_VISITOR_STATS = {
  cisauk: {
    dailyVisitors: 148,
    takeAwayShare: 64, // persen
    wfcShare: 36,      // persen
    peakHours: "07.30–09.00 WIB & 17.00–19.00 WIB",
    avgOrderValue: 22500,
    baseSoldQty: {
      "tc-01": 195,
      "tc-02": 140,
      "tc-03": 85,
      "tc-04": 75,
      "tc-05": 92,
      "tc-06": 40
    }
  },
  bsd: {
    dailyVisitors: 172,
    takeAwayShare: 42,
    wfcShare: 58,
    peakHours: "10.00–13.00 WIB & 14.00–17.00 WIB",
    avgOrderValue: 29000,
    baseSoldQty: {
      "tc-01": 125,
      "tc-02": 70,
      "tc-03": 80,
      "tc-04": 70,
      "tc-05": 98,
      "tc-06": 55
    }
  }
};

const BASE_FINANCIALS = {
  cisauk: {
    grossRevenue: 3330000,
    discountTotal: 285000,
    byPayment: { QRIS: 1450000, GoPay: 780000, OVO: 460000, Dana: 355000 }
  },
  bsd: {
    grossRevenue: 4988000,
    discountTotal: 410000,
    byPayment: { QRIS: 2150000, GoPay: 1080000, OVO: 720000, Dana: 628000 }
  }
};

export default function AnalyticsPanel({ outlet, menuItems, orderHistory }) {
  const [activeTab, setActiveTab] = useState("visitors");

  const outletId = outlet.id;
  const visitorBase = BASE_VISITOR_STATS[outletId] || BASE_VISITOR_STATS.cisauk;
  const finBase = BASE_FINANCIALS[outletId] || BASE_FINANCIALS.cisauk;

  // Filter pesanan sesi ini khusus outlet aktif
  const outletOrders = orderHistory.filter((ord) => ord.outletId === outletId);

  // 1. Statistik Pengunjung (termasuk tambahan pesanan baru di sesi ini)
  const sessionTakeAway = outletOrders.filter((o) => o.mode === "takeaway").length;
  const sessionWfc = outletOrders.filter((o) => o.mode === "wfc").length;
  const totalVisitors = visitorBase.dailyVisitors + outletOrders.length;

  // 2. Produk Terlaris (gabungan data awal + qty pesanan baru)
  const sessionQtyByMenuId = {};
  outletOrders.forEach((ord) => {
    ord.items.forEach((item) => {
      sessionQtyByMenuId[item.id] = (sessionQtyByMenuId[item.id] || 0) + item.qty;
    });
  });

  const bestSellers = menuItems
    .map((m) => {
      const initialSold = visitorBase.baseSoldQty[m.id] || 50;
      const addedSold = sessionQtyByMenuId[m.id] || 0;
      return {
        ...m,
        totalSold: initialSold + addedSold,
        addedSold
      };
    })
    .sort((a, b) => b.totalSold - a.totalSold);

  // 3. Laporan Keuangan (gabungan data awal + transaksi baru)
  let sessionGross = 0;
  let sessionDiscount = 0;
  const sessionByPayment = { QRIS: 0, GoPay: 0, OVO: 0, Dana: 0 };

  outletOrders.forEach((ord) => {
    sessionGross += ord.grossTotal || ord.total;
    sessionDiscount += ord.discountAmount || 0;
    if (sessionByPayment[ord.payment] !== undefined) {
      sessionByPayment[ord.payment] += ord.total;
    }
  });

  const grossRevenue = finBase.grossRevenue + sessionGross;
  const discountTotal = finBase.discountTotal + sessionDiscount;
  const netRevenue = grossRevenue - discountTotal;

  return (
    <section className="analytics-panel">
      <div className="analytics-header">
        <div>
          <h2>Dashboard & Laporan {outlet.name}</h2>
          <p>{outlet.area} • Ringkasan real-time prototipe</p>
        </div>

        <div className="analytics-tabs">
          <button
            type="button"
            className={`a-tab ${activeTab === "visitors" ? "active" : ""}`}
            onClick={() => setActiveTab("visitors")}
          >
            Statistik Pengunjung
          </button>
          <button
            type="button"
            className={`a-tab ${activeTab === "bestsellers" ? "active" : ""}`}
            onClick={() => setActiveTab("bestsellers")}
          >
            Produk Terlaris
          </button>
          <button
            type="button"
            className={`a-tab ${activeTab === "finance" ? "active" : ""}`}
            onClick={() => setActiveTab("finance")}
          >
            Laporan Keuangan
          </button>
        </div>
      </div>

      {/* TAB 1: STATISTIK PENGUNJUNG */}
      {activeTab === "visitors" && (
        <div className="analytics-body">
          <div className="kpi-grid">
            <div className="kpi-card">
              <span>Total Pengunjung Hari Ini</span>
              <strong>{totalVisitors} Orang</strong>
              <small>+{outletOrders.length} transaksi baru di sesi ini</small>
            </div>
            <div className="kpi-card">
              <span>Komposisi Layanan</span>
              <strong>
                {visitorBase.takeAwayShare}% Take Away • {visitorBase.wfcShare}% WFC
              </strong>
              <small>
                Sesi ini: {sessionTakeAway} Take Away, {sessionWfc} WFC
              </small>
            </div>
            <div className="kpi-card">
              <span>Rata-Rata Belanja</span>
              <strong>{formatRupiah(visitorBase.avgOrderValue)}</strong>
              <small>Jam ramai: {visitorBase.peakHours}</small>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUK TERLARIS */}
      {activeTab === "bestsellers" && (
        <div className="analytics-body">
          <div className="ranking-list">
            {bestSellers.map((prod, index) => (
              <div key={prod.id} className="ranking-row">
                <div className="ranking-left">
                  <span className="rank-badge">#{index + 1}</span>
                  <div>
                    <strong>{prod.name}</strong>
                    <small>{prod.category}</small>
                  </div>
                </div>
                <div className="ranking-right">
                  <strong>{prod.totalSold} porsi</strong>
                  {prod.addedSold > 0 && (
                    <small className="added-pill">+{prod.addedSold} baru</small>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: LAPORAN KEUANGAN */}
      {activeTab === "finance" && (
        <div className="analytics-body">
          <div className="kpi-grid">
            <div className="kpi-card">
              <span>Omzet Kotor</span>
              <strong>{formatRupiah(grossRevenue)}</strong>
              <small>Sebelum potongan promo/diskon</small>
            </div>
            <div className="kpi-card">
              <span>Total Diskon / Promo</span>
              <strong>-{formatRupiah(discountTotal)}</strong>
              <small>Promo komuter & bundle WFC</small>
            </div>
            <div className="kpi-card highlight-kpi">
              <span>Omzet Bersih</span>
              <strong>{formatRupiah(netRevenue)}</strong>
              <small>Tercatat di cabang {outlet.name}</small>
            </div>
          </div>

          <div className="payment-breakdown">
            <h3>Rincian Metode Pembayaran</h3>
            <div className="payment-grid">
              {Object.keys(sessionByPayment).map((method) => {
                const amount =
                  (finBase.byPayment[method] || 0) + (sessionByPayment[method] || 0);
                return (
                  <div key={method} className="payment-box">
                    <span>{method}</span>
                    <strong>{formatRupiah(amount)}</strong>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}