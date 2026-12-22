import { useEffect, useRef, useState } from "react";
import { api, DEFAULT_SELLER_ID, getFollowerKey } from "../api/client";
import { useLang } from "../i18n/translations";
import TikTokLiveRoomModal from "./TikTokLiveRoomModal";

const formatRupiah = (num) => "Rp" + Number(num || 0).toLocaleString("id-ID");

const DUMMY_SHORT_VIDEOS = [
  {
    id: "dummy-short-1",
    title: "Racik Kopi Susu Gula Aren Signature 30 Detik",
    caption: "Espresso house blend + gula aren organik, favorit komuter pagi!",
    videoUrl: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    durationSeconds: 30,
    likeCount: 128,
    status: "PUBLISHED",
    isDummy: true,
    product: {
      id: "tc-01",
      title: "Kopi Susu Gula Aren",
      price: 21000,
      category: "Signature Coffee",
      description: "Espresso house blend, susu segar, dan gula aren organik.",
    },
  },
  {
    id: "dummy-short-2",
    title: "Freshly Baked Butter Croissant Setiap Pagi",
    caption: "Renyah di luar, lembut & buttery di dalam. Cocok buat teman WFC!",
    videoUrl: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    durationSeconds: 24,
    likeCount: 94,
    status: "PUBLISHED",
    isDummy: true,
    product: {
      id: "tc-04",
      title: "Butter Croissant",
      price: 14000,
      category: "Snack",
      description: "Croissant renyah hangat yang dipanggang setiap pagi.",
    },
  },
  {
    id: "dummy-short-3",
    title: "Paket WFC Hemat: Kopi + Croissant Cuma Rp32rb",
    caption: "Solusi kerja dari kafe dengan Wi-Fi kencang & stopkontak di tiap meja.",
    videoUrl: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    durationSeconds: 45,
    likeCount: 215,
    status: "PUBLISHED",
    isDummy: true,
    product: {
      id: "tc-05",
      title: "Paket WFC Hemat (Kopi + Croissant)",
      price: 32000,
      category: "Paket Bundle",
      description: "1 Kopi Susu Gula Aren + 1 Butter Croissant untuk teman kerja.",
    },
  },
];

const DUMMY_LIVE_SESSIONS = [
  {
    id: "dummy-live-1",
    title: "Live Seduh Pagi: Promo Kopi Susu & Croissant",
    description: "Tanya jawab barista & klaim voucher spesial live.",
    status: "LIVE",
    viewerCount: 42,
    streamKey: "live_tocoffee_pagi",
    products: [
      {
        isPinned: true,
        product: { id: "tc-01", title: "Kopi Susu Gula Aren", price: 21000, category: "Signature Coffee" },
      },
    ],
  },
  {
    id: "dummy-live-2",
    title: "Ngopi Sore & Review Paket Nongkrong Berdua",
    description: "Jadwal live sore jam 16.00 WIB bareng tim toco market Cisauk.",
    status: "SCHEDULED",
    viewerCount: 15,
    streamKey: "live_tocoffee_sore",
    products: [
      {
        isPinned: true,
        product: { id: "tc-06", title: "Paket Nongkrong Berdua", price: 52000, category: "Paket Bundle" },
      },
    ],
  },
];

export default function ShortPage({ refreshKey = 0, onSelectProduct, onOpenLiveStudio }) {
  const { t } = useLang();
  const [viewMode, setViewMode] = useState("all"); // "all" | "live"
  const [shortVideos, setShortVideos] = useState(DUMMY_SHORT_VIDEOS);
  const [liveSessions, setLiveSessions] = useState(DUMMY_LIVE_SESSIONS);
  const [likedIds, setLikedIds] = useState({});
  const [activeIndex, setActiveIndex] = useState(0);
  const [activeLiveRoom, setActiveLiveRoom] = useState(null);
  const [followState, setFollowState] = useState({ isFollowing: false, followerCount: 0 });
  const feedRef = useRef(null);

  const loadFollow = async () => {
    try {
      const res = await api.getFollowStatus(DEFAULT_SELLER_ID, getFollowerKey());
      setFollowState({
        isFollowing: Boolean(res.isFollowing),
        followerCount: res.followerCount ?? 0,
      });
    } catch {
      // Ignore if offline
    }
  };

  useEffect(() => {
    let active = true;
    const loadShortAndLive = async () => {
      try {
        const [videos, lives] = await Promise.all([
          api.getShortVideos(DEFAULT_SELLER_ID),
          api.getLiveSessions(DEFAULT_SELLER_ID),
        ]);
        if (!active) return;

        if (Array.isArray(videos) && videos.length > 0) {
          const merged = [
            ...videos.filter((v) => v.status === "PUBLISHED"),
            ...DUMMY_SHORT_VIDEOS,
          ];
          setShortVideos(merged);
          setActiveIndex(0);
        } else {
          setShortVideos(DUMMY_SHORT_VIDEOS);
        }

        if (Array.isArray(lives) && lives.length > 0) {
          setLiveSessions(lives);
        } else {
          setLiveSessions(DUMMY_LIVE_SESSIONS);
        }
      } catch {
        if (!active) return;
        setShortVideos(DUMMY_SHORT_VIDEOS);
        setLiveSessions(DUMMY_LIVE_SESSIONS);
      }
    };

    loadShortAndLive();
    loadFollow();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const handleToggleFollow = async () => {
    try {
      const key = getFollowerKey();
      const res = followState.isFollowing
        ? await api.unfollowSeller(DEFAULT_SELLER_ID, key)
        : await api.followSeller(DEFAULT_SELLER_ID, key);
      setFollowState({
        isFollowing: Boolean(res.isFollowing),
        followerCount: res.followerCount ?? 0,
      });
    } catch {
      setFollowState((prev) => ({
        isFollowing: !prev.isFollowing,
        followerCount: prev.isFollowing ? Math.max(0, prev.followerCount - 1) : prev.followerCount + 1,
      }));
    }
  };

  const handleLike = async (video) => {
    setLikedIds((prev) => ({ ...prev, [video.id]: !prev[video.id] }));
    setShortVideos((prev) =>
      prev.map((item) =>
        item.id === video.id
          ? { ...item, likeCount: (item.likeCount || 0) + (likedIds[video.id] ? -1 : 1) }
          : item
      )
    );

    if (!video.isDummy) {
      try {
        await api.likeShortVideo(video.id);
      } catch {
        // Keep optimistic UI if backend offline
      }
    }
  };

  const scrollToSlide = (nextIdx) => {
    const clamped = Math.max(0, Math.min(shortVideos.length - 1, nextIdx));
    setActiveIndex(clamped);
    const container = feedRef.current;
    if (!container) return;
    const target = container.children[clamped];
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleFeedScroll = () => {
    const container = feedRef.current;
    if (!container || container.clientHeight === 0) return;
    const idx = Math.round(container.scrollTop / container.clientHeight);
    if (idx !== activeIndex && idx >= 0 && idx < shortVideos.length) {
      setActiveIndex(idx);
    }
  };

  const handleShowLiveList = () => {
    setViewMode("live");
    setTimeout(() => {
      document.getElementById("short-live-list-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  return (
    <div className="toco-short-page">
      <section className="toco-section">
        <div className="toco-section-header">
          <div>
            <div className="toco-eyebrow">{t("shortEyebrow")}</div>
            <h2 className="toco-section-title">{t("shortTitle")}</h2>
            <p className="toco-section-sub">
              {t("shortSub")}
            </p>
          </div>

          <div className="toco-short-header-actions">
            <button
              type="button"
              className={`toco-btn-outline ${viewMode === "all" ? "active-pill" : ""}`}
              onClick={() => setViewMode("all")}
            >
              🎬 Short Feed ({shortVideos.length})
            </button>
            <button
              type="button"
              className="toco-btn-live-list"
              onClick={handleShowLiveList}
            >
              {t("shortSeeLive")} ({liveSessions.length})
            </button>
          </div>
        </div>

        {viewMode === "all" && (
          <div className="toco-short-stage">
            <div
              ref={feedRef}
              className="toco-short-feed"
              onScroll={handleFeedScroll}
            >
              {shortVideos.map((video, idx) => (
                <article key={video.id} className="toco-short-slide">
                  <video
                    src={video.videoUrl}
                    controls
                    playsInline
                    loop
                    muted
                    autoPlay={idx === activeIndex}
                    preload="metadata"
                    className="toco-short-slide-video"
                  />

                  <div className="toco-short-slide-top">
                    <span className="toco-short-counter">
                      {idx + 1} / {shortVideos.length}
                    </span>
                    <span className="toco-duration-badge">{video.durationSeconds || 30}s</span>
                    {video.isDummy && <span className="toco-short-dummy-badge">Demo Short</span>}
                  </div>

                  <div className="toco-short-slide-actions">
                    <button
                      type="button"
                      className="toco-short-action-btn"
                      onClick={() => handleLike(video)}
                      title="Suka video ini"
                    >
                      <span>{likedIds[video.id] ? "❤️" : "🤍"}</span>
                      <small>{video.likeCount || 0}</small>
                    </button>
                    <button
                      type="button"
                      className="toco-short-action-btn"
                      disabled={idx === 0}
                      onClick={() => scrollToSlide(idx - 1)}
                      title="Slide ke atas"
                    >
                      ▲
                    </button>
                    <button
                      type="button"
                      className="toco-short-action-btn"
                      disabled={idx === shortVideos.length - 1}
                      onClick={() => scrollToSlide(idx + 1)}
                      title="Slide ke bawah"
                    >
                      ▼
                    </button>
                  </div>

                  <div className="toco-short-slide-overlay">
                    <div className="toco-short-seller-row">
                      <span className="toco-short-seller-name">
                        🏪 {video.seller?.storeName || "toco market - Cisauk"} ({followState.followerCount} Pengikut)
                        {video.seller?.storeAddress ? ` • 📍 ${video.seller.storeAddress}` : ""}
                      </span>
                      <button
                        type="button"
                        className={`tiktok-follow-btn ${followState.isFollowing ? "following" : ""}`}
                        onClick={handleToggleFollow}
                      >
                        {followState.isFollowing ? "✓ Mengikuti" : "+ Follow"}
                      </button>
                    </div>
                    <h3 className="toco-short-slide-title">{video.title}</h3>
                    {video.caption && <p className="toco-short-slide-caption">{video.caption}</p>}

                    {video.product && (
                      <div className="toco-short-slide-product">
                        <div>
                          <span>🛍 {video.product.title}</span>
                          <strong>{formatRupiah(video.product.price)}</strong>
                        </div>
                        {onSelectProduct && (
                          <button
                            type="button"
                            className="toco-btn-yellow"
                            onClick={() => onSelectProduct(video.product)}
                          >
                            + Beli
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Daftar Live di dalam Halaman Short */}
      <section id="short-live-list-section" className="toco-section">
        <div className="toco-section-header">
          <div>
            <div className="toco-eyebrow">LIVE STREAMING</div>
            <h2 className="toco-section-title">{t("shortLiveListTitle")} ({liveSessions.length})</h2>
          </div>
          {onOpenLiveStudio && (
            <button type="button" className="toco-btn-dark" onClick={onOpenLiveStudio}>
              📷 Kelola / Mulai Live
            </button>
          )}
        </div>

        <div className="toco-card-grid">
          {liveSessions.map((session) => {
            const pinned = session.products?.find((p) => p.isPinned)?.product || session.products?.[0]?.product;
            return (
              <article key={session.id} className="toco-live-card">
                <div className="toco-live-cover">
                  <span className={`toco-status-badge ${String(session.status).toLowerCase()}`}>
                    {session.status === "LIVE" ? "● LIVE" : session.status}
                  </span>
                  <span className="toco-viewer-badge">👁 {session.viewerCount || 0}</span>
                  <div className="toco-live-play">▶</div>
                </div>

                <div className="toco-card-body">
                  <h4 className="toco-card-title">{session.title}</h4>
                  {session.seller?.storeName && (
                    <p className="toco-card-meta">
                      🏪 {session.seller.storeName}
                      {session.seller.storeAddress ? ` • 📍 ${session.seller.storeAddress}` : ""}
                    </p>
                  )}
                  {session.description && <p className="toco-card-desc">{session.description}</p>}
                  {pinned && (
                    <div className="toco-pinned-product">
                      <span>📌 {pinned.title}</span>
                      <strong>{formatRupiah(pinned.price)}</strong>
                    </div>
                  )}
                  <div className="toco-card-footer">
                    <button
                      type="button"
                      className="toco-btn-dark"
                      onClick={() => setActiveLiveRoom(session)}
                    >
                      {t("shortWatchLive")}
                    </button>
                    {pinned && onSelectProduct && (
                      <button
                        type="button"
                        className="toco-btn-yellow"
                        onClick={() => onSelectProduct(pinned)}
                      >
                        + Beli
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {activeLiveRoom && (
        <TikTokLiveRoomModal
          session={activeLiveRoom}
          isHost={false}
          onClose={() => setActiveLiveRoom(null)}
          onSelectProduct={onSelectProduct}
          onSessionUpdated={loadFollow}
        />
      )}
    </div>
  );
}
