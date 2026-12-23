import { useState } from "react";

const formatRupiah = (num) => "Rp" + Number(num || 0).toLocaleString("id-ID");

export default function AnalyticsPanel({ outlet, menuItems = [], orderHistory = [] }) {
  const [activeTab, setActiveTab] = useState("visitors");
  const orders = orderHistory.filter((order) => order.outletId === outlet.id);
  const totalRevenue = orders.reduce((sum, order) => sum + Number(order.total || 0), 0);
  const totalDiscount = orders.reduce((sum, order) => sum + Number(order.discountAmount || 0), 0);
  const takeAway = orders.filter((order) => order.mode === "takeaway").length;
  const wfc = orders.filter((order) => order.mode === "wfc").length;
  const soldByProduct = {};
  orders.forEach((order) => order.items?.forEach((item) => {
    soldByProduct[item.id] = (soldByProduct[item.id] || 0) + Number(item.qty || 0);
  }));
  const bestSellers = menuItems
    .map((item) => ({ ...item, totalSold: soldByProduct[item.id] || 0 }))
    .filter((item) => item.totalSold > 0)
    .sort((a, b) => b.totalSold - a.totalSold);
  const payments = {};
  orders.forEach((order) => {
    if (order.payment) payments[order.payment] = (payments[order.payment] || 0) + Number(order.total || 0);
  });

  return (
    <section className="analytics-panel">
      <div className="analytics-header">
        <div>
          <h2>Dashboard &amp; Laporan {outlet.name}</h2>
          <p>{outlet.area} · Berdasarkan transaksi yang tercatat</p>
        </div>
        <div className="analytics-tabs">
          <button type="button" className={`a-tab ${activeTab === "visitors" ? "active" : ""}`} onClick={() => setActiveTab("visitors")}>Statistik Pengunjung</button>
          <button type="button" className={`a-tab ${activeTab === "bestsellers" ? "active" : ""}`} onClick={() => setActiveTab("bestsellers")}>Produk Terlaris</button>
          <button type="button" className={`a-tab ${activeTab === "finance" ? "active" : ""}`} onClick={() => setActiveTab("finance")}>Laporan Keuangan</button>
        </div>
      </div>

      {activeTab === "visitors" && <div className="analytics-body"><div className="kpi-grid">
        <div className="kpi-card"><span>Transaksi Tercatat</span><strong>{orders.length}</strong><small>Pesanan outlet ini</small></div>
        <div className="kpi-card"><span>Komposisi Layanan</span><strong>{takeAway} Take Away · {wfc} WFC</strong><small>Dari transaksi yang tercatat</small></div>
        <div className="kpi-card"><span>Rata-Rata Belanja</span><strong>{formatRupiah(orders.length ? totalRevenue / orders.length : 0)}</strong><small>Berdasarkan transaksi yang tercatat</small></div>
      </div></div>}

      {activeTab === "bestsellers" && <div className="analytics-body"><div className="ranking-list">
        {bestSellers.map((product, index) => <div key={product.id} className="ranking-row">
          <div className="ranking-left"><span className="rank-badge">#{index + 1}</span><div><strong>{product.name}</strong><small>{product.category}</small></div></div>
          <div className="ranking-right"><strong>{product.totalSold} terjual</strong></div>
        </div>)}
        {bestSellers.length === 0 && <p>Belum ada data penjualan produk.</p>}
      </div></div>}

      {activeTab === "finance" && <div className="analytics-body">
        <div className="kpi-grid">
          <div className="kpi-card"><span>Omzet Kotor</span><strong>{formatRupiah(totalRevenue + totalDiscount)}</strong><small>Dari transaksi yang tercatat</small></div>
          <div className="kpi-card"><span>Total Diskon / Promo</span><strong>-{formatRupiah(totalDiscount)}</strong><small>Dari transaksi yang tercatat</small></div>
          <div className="kpi-card highlight-kpi"><span>Omzet Bersih</span><strong>{formatRupiah(totalRevenue)}</strong><small>{outlet.name}</small></div>
        </div>
        <div className="payment-breakdown"><h3>Rincian Metode Pembayaran</h3><div className="payment-grid">
          {Object.entries(payments).map(([method, amount]) => <div key={method} className="payment-box"><span>{method}</span><strong>{formatRupiah(amount)}</strong></div>)}
          {Object.keys(payments).length === 0 && <p>Belum ada data pembayaran.</p>}
        </div></div>
      </div>}
    </section>
  );
}
