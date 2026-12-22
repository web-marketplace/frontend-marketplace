import { useEffect, useRef, useState } from "react";
import { api, DEFAULT_SELLER_ID, getFollowerKey, getWebRtcIceServers } from "../api/client";

const formatRupiah = (num) => "Rp" + Number(num || 0).toLocaleString("id-ID");

export default function TikTokLiveRoomModal({
  session,
  hostStream = null,
  isHost = false,
  onClose,
  onSelectProduct,
  onSessionUpdated,
  currentUsername = "Pengguna",
}) {
  const videoRef = useRef(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [likeCount, setLikeCount] = useState(session?.likeCount || 0);
  const [showEtalase, setShowEtalase] = useState(false);
  const [localSession, setLocalSession] = useState(session);
  const [viewerMuted, setViewerMuted] = useState(true);
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
  const [streamConnectionState, setStreamConnectionState] = useState("Menghubungkan ke kamera host...");

  // Follow Store / Seller state
  const sellerId = localSession?.sellerId || localSession?.seller?.id || DEFAULT_SELLER_ID;
  const storeName = localSession?.seller?.storeName || "toco market - Cisauk";
  const storeAddress = localSession?.seller?.storeAddress || "";
  const [followerCount, setFollowerCount] = useState(
    localSession?.seller?.followerCount || 0
  );
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  useEffect(() => {
    setLocalSession(session);
    setLikeCount(session?.likeCount || 0);
  }, [session]);

  useEffect(() => {
    if (videoRef.current && hostStream) {
      videoRef.current.srcObject = hostStream;
    }
  }, [hostStream]);

  useEffect(() => {
    if (!localSession?.id || isHost || hostStream || localSession.status !== "LIVE") return undefined;
    const peerId = globalThis.crypto?.randomUUID?.() || `viewer_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const connection = new RTCPeerConnection({ iceServers: getWebRtcIceServers() });
    let stopped = false;
    let cursor = 0;
    const pendingCandidates = [];
    const send = (type, payload) => api.postStreamSignal(localSession.id, {
      peerId, from: "viewer", type, payload,
    }).catch(() => {});

    connection.ontrack = (event) => {
      if (videoRef.current) {
        videoRef.current.srcObject = event.streams[0] || new MediaStream([event.track]);
        videoRef.current.play().catch(() => {});
        setHasRemoteVideo(true);
        setStreamConnectionState("Terhubung ke kamera host");
      }
    };
    connection.onicecandidate = (event) => {
      if (event.candidate) send("candidate", event.candidate.toJSON());
    };
    connection.onconnectionstatechange = () => {
      if (connection.connectionState === "failed") setStreamConnectionState("Koneksi ke host gagal");
      else if (connection.connectionState === "disconnected") setStreamConnectionState("Menghubungkan ulang...");
    };

    const connect = async () => {
      try {
        connection.addTransceiver("video", { direction: "recvonly" });
        connection.addTransceiver("audio", { direction: "recvonly" });
        const offer = await connection.createOffer();
        await connection.setLocalDescription(offer);
        await send("offer", connection.localDescription);
        while (!stopped) {
          const signals = await api.getStreamSignals(localSession.id, "viewer", peerId, cursor);
          for (const signal of signals) {
            cursor = Math.max(cursor, signal.id);
            if (signal.type === "answer" && !connection.remoteDescription) {
              await connection.setRemoteDescription(signal.payload);
              for (const candidate of pendingCandidates.splice(0)) await connection.addIceCandidate(candidate);
            } else if (signal.type === "candidate") {
              if (connection.remoteDescription) await connection.addIceCandidate(signal.payload);
              else pendingCandidates.push(signal.payload);
            }
          }
          if (!stopped) await new Promise((resolve) => setTimeout(resolve, 350));
        }
      } catch (error) {
        if (!stopped) setStreamConnectionState(error?.message || "Tidak dapat terhubung ke siaran host");
      }
    };
    connect();
    return () => {
      stopped = true;
      send("leave");
      connection.close();
    };
  }, [localSession?.id, localSession?.status, isHost, hostStream]);

  useEffect(() => {
    if (!localSession?.id) return;
    let active = true;

    const loadRoomData = async () => {
      try {
        const followData = await api.getFollowStatus(sellerId, getFollowerKey());
        if (active && followData) {
          setIsFollowing(Boolean(followData.isFollowing));
          setFollowerCount(followData.followerCount ?? 0);
        }
      } catch {
        // Ignore for dummy offline sessions
      }

      if (!String(localSession.id).startsWith("dummy-")) {
        try {
          const list = await api.getLiveComments(localSession.id);
          if (active && Array.isArray(list)) {
            setComments(list);
          }
        } catch {
          // Ignore
        }
      } else {
        setComments([
          { id: "c1", senderName: "Rina", message: "Kak spill Kopi Susu Gula Arennya dong!" },
          { id: "c2", senderName: "Dimas", message: "Ada promo live hari ini kak?" },
        ]);
      }
    };

    loadRoomData();
    if (String(localSession.id).startsWith("dummy-")) {
      return () => {
        active = false;
      };
    }

    // Real-time polling for comments, likes, viewers, and pinned products
    const interval = setInterval(async () => {
      try {
        const [latestSession, latestComments] = await Promise.all([
          api.getLiveSession(localSession.id),
          api.getLiveComments(localSession.id),
        ]);
        if (!active) return;
        if (latestSession) {
          setLocalSession(latestSession);
          setLikeCount(latestSession.likeCount ?? 0);
          if (latestSession.seller?.followerCount !== undefined) {
            setFollowerCount(latestSession.seller.followerCount);
          }
        }
        if (Array.isArray(latestComments)) {
          setComments(latestComments);
        }
      } catch {
        // Ignore transient polling errors
      }
    }, 2000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [localSession?.id, sellerId]);

  if (!localSession) return null;

  const products = localSession.products || [];
  const pinnedEntry = products.find((p) => p.isPinned) || products[0];
  const pinnedProduct = pinnedEntry?.product;

  const handleToggleFollow = async () => {
    setFollowLoading(true);
    try {
      const key = getFollowerKey();
      const res = isFollowing
        ? await api.unfollowSeller(sellerId, key)
        : await api.followSeller(sellerId, key);
      setIsFollowing(res.isFollowing);
      setFollowerCount(res.followerCount);
      onSessionUpdated?.();
    } catch {
      setIsFollowing((prev) => !prev);
      setFollowerCount((prev) => (isFollowing ? Math.max(0, prev - 1) : prev + 1));
    } finally {
      setFollowLoading(false);
    }
  };

  const handleLikeLive = async () => {
    setLikeCount((c) => c + 1);
    if (!String(localSession.id).startsWith("dummy-")) {
      try {
        const res = await api.likeLiveSession(localSession.id);
        setLikeCount(res.likeCount);
      } catch {
        // Keep optimistic count
      }
    }
  };

  const handleSendComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    const text = commentText.trim();
    const name = currentUsername || "Pengguna";
    setCommentText("");

    if (String(localSession.id).startsWith("dummy-")) {
      setComments((prev) => [...prev, { id: String(Date.now()), senderName: name, message: text }]);
      return;
    }

    try {
      const created = await api.postLiveComment(localSession.id, {
        senderName: name,
        message: text,
      });
      setComments((prev) => [...prev, created]);
    } catch {
      setComments((prev) => [...prev, { id: String(Date.now()), senderName: name, message: text }]);
    }
  };

  const handlePinProduct = async (productId) => {
    if (String(localSession.id).startsWith("dummy-")) return;
    try {
      await api.pinLiveProduct(localSession.id, productId);
      setLocalSession((prev) => ({
        ...prev,
        products: (prev.products || []).map((entry) => ({
          ...entry,
          isPinned: entry.productId === productId || entry.product?.id === productId,
        })),
      }));
      onSessionUpdated?.();
    } catch (err) {
      console.warn(err.message);
    }
  };

  return (
    <div className="tiktok-live-backdrop" onClick={onClose}>
      <div className="tiktok-live-room" onClick={(e) => e.stopPropagation()}>
        {/* Video / Camera Background */}
        <div className="tiktok-live-stage">
          {hostStream || (!isHost && localSession.status === "LIVE") ? (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted={isHost || viewerMuted}
                className="tiktok-live-video"
              />
              {!isHost && !hasRemoteVideo && (
                <div className="tiktok-live-placeholder" style={{ position: "absolute", inset: 0 }}>
                  <div className="tiktok-live-pulse">🔴 LIVE STREAMING</div>
                  <h3>{localSession.title}</h3>
                  <p>{streamConnectionState}</p>
                </div>
              )}
              {!isHost && hasRemoteVideo && (
                <button
                  type="button"
                  onClick={() => setViewerMuted((m) => !m)}
                  style={{
                    position: "absolute",
                    top: "64px",
                    right: "12px",
                    zIndex: 4,
                    border: "none",
                    borderRadius: "999px",
                    padding: "6px 10px",
                    fontSize: "12px",
                    fontWeight: 700,
                    background: "rgba(17, 24, 39, 0.78)",
                    color: "#ffffff",
                    cursor: "pointer",
                  }}
                >
                  {viewerMuted ? "🔇 Nyalakan Suara" : "🔊 Suara Aktif"}
                </button>
              )}
            </>
          ) : (
            <div className="tiktok-live-placeholder">
              <div className="tiktok-live-pulse">🔴 LIVE STREAMING</div>
              <h3>{localSession.title}</h3>
              <p>{!isHost ? streamConnectionState : localSession.description || "Siaran langsung jualan interaktif"}</p>
            </div>
          )}
        </div>

        {/* Top Bar: Host Info + Follow Button + Viewers */}
        <div className="tiktok-live-top">
          <div className="tiktok-host-pill">
            <div className="tiktok-host-avatar">T</div>
            <div className="tiktok-host-meta">
              <strong>{storeName}</strong>
              <small>
                {followerCount} Pengikut{storeAddress ? ` • 📍 ${storeAddress}` : ""}
              </small>
            </div>
            <button
              type="button"
              className={`tiktok-follow-btn ${isFollowing ? "following" : ""}`}
              onClick={handleToggleFollow}
              disabled={followLoading}
            >
              {isFollowing ? "✓ Mengikuti" : "+ Follow"}
            </button>
          </div>

          <div className="tiktok-live-stats">
            <span className="tiktok-badge-live">
              {localSession.status === "LIVE" ? "● LIVE" : localSession.status}
            </span>
            <span className="tiktok-badge-viewer">👁 {localSession.viewerCount || 0}</span>
            <button type="button" className="tiktok-close-btn" onClick={onClose} aria-label="Tutup Live">
              ×
            </button>
          </div>
        </div>

        {/* Bottom Overlay: Comments + Keranjang Kuning + Tap Like */}
        <div className="tiktok-live-bottom">
          <div className="tiktok-comments-box">
            {comments.length === 0 ? (
              <div className="tiktok-comment-item system">
                Selamat datang di Live {storeName}! Tanyakan produk di bawah 👇
              </div>
            ) : (
              comments.slice(-6).map((c) => (
                <div key={c.id} className="tiktok-comment-item">
                  <b>{c.senderName}:</b> {c.message}
                </div>
              ))
            )}
          </div>

          {/* Floating Pinned Product (Keranjang Kuning) */}
          {pinnedProduct && (
            <div className="tiktok-pinned-card">
              <div className="tiktok-pinned-info">
                <span className="tiktok-pinned-tag">📌 Sedang Dipromosikan</span>
                <strong>{pinnedProduct.title}</strong>
                <small>{formatRupiah(pinnedProduct.price)}</small>
              </div>
              <button
                type="button"
                className="tiktok-buy-now-btn"
                onClick={() => onSelectProduct?.(pinnedProduct)}
              >
                🛒 Beli
              </button>
            </div>
          )}

          {/* Action Row: Etalase + Comment Input + Tap Like */}
          <div className="tiktok-action-bar">
            <button
              type="button"
              className="tiktok-etalase-btn"
              onClick={() => setShowEtalase((v) => !v)}
              title="Lihat produk di live ini"
            >
              🛍️ {products.length}
            </button>

            <form className="tiktok-comment-form" onSubmit={handleSendComment}>
              <span className="tiktok-name-input" title="Username akun">{currentUsername}</span>
              <input
                type="text"
                className="tiktok-msg-input"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Tanya host di sini..."
              />
              <button type="submit" className="tiktok-send-btn">
                Kirim
              </button>
            </form>

            <button
              type="button"
              className="tiktok-like-btn"
              onClick={handleLikeLive}
              title="Tap-tap suka"
            >
              ❤️ <span>{likeCount}</span>
            </button>
          </div>
        </div>

        {/* Etalase Drawer inside Live Room */}
        {showEtalase && (
          <div className="tiktok-etalase-drawer">
            <div className="tiktok-etalase-head">
              <strong>🛍️ Etalase Live ({products.length})</strong>
              <button type="button" onClick={() => setShowEtalase(false)}>
                Tutup
              </button>
            </div>
            <div className="tiktok-etalase-list">
              {products.length === 0 ? (
                <p className="muted">Belum ada produk ditautkan ke sesi live ini.</p>
              ) : (
                products.map((entry) => {
                  const prod = entry.product;
                  if (!prod) return null;
                  return (
                    <div key={prod.id} className="tiktok-etalase-item">
                      <div>
                        <strong>
                          {entry.isPinned && "📌 "}
                          {prod.title}
                        </strong>
                        <small>{formatRupiah(prod.price)}</small>
                      </div>
                      <div style={{ display: "flex", gap: "6px" }}>
                        {isHost && !entry.isPinned && (
                          <button
                            type="button"
                            className="toco-btn-outline"
                            onClick={() => handlePinProduct(prod.id)}
                          >
                            Pin
                          </button>
                        )}
                        <button
                          type="button"
                          className="toco-btn-yellow"
                          onClick={() => onSelectProduct?.(prod)}
                        >
                          Beli
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
