import { useEffect, useRef, useState } from "react";
import { api, DEFAULT_SELLER_ID, getWebRtcIceServers } from "../api/client";
import { useLang } from "../i18n/translations";
import TikTokLiveRoomModal from "./TikTokLiveRoomModal";

const formatRupiah = (num) => "Rp" + Number(num || 0).toLocaleString("id-ID");

export default function LiveVideoSection({ refreshKey = 0, onSelectProduct, onLiveSessionsChanged, currentUsername = "Pengguna" }) {
  const { lang } = useLang();
  const isEn = lang === "en";
  const [activeTab, setActiveTab] = useState("live"); // "live" | "video"
  const [products, setProducts] = useState([]);
  const [liveSessions, setLiveSessions] = useState([]);
  const [shortVideos, setShortVideos] = useState([]);
  const [isBackendOnline, setIsBackendOnline] = useState(true);
  const [liveMsg, setLiveMsg] = useState({ type: "", text: "" });
  const [videoMsg, setVideoMsg] = useState({ type: "", text: "" });

  // Camera & MediaRecorder state
  const videoPreviewRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const hostPeersRef = useRef(new Map());
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const recordTimerRef = useRef(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState("user");
  const [cameraError, setCameraError] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState("");
  const [activeLiveStreamId, setActiveLiveStreamId] = useState(null);
  const [openLiveRoomSession, setOpenLiveRoomSession] = useState(null);

  // Live Session Manual CRUD Form
  const [editingLiveId, setEditingLiveId] = useState(null);
  const [liveTitle, setLiveTitle] = useState("");
  const [liveDesc, setLiveDesc] = useState("");
  const [liveProductIds, setLiveProductIds] = useState([]);

  // Short Video Manual CRUD Form
  const [editingVideoId, setEditingVideoId] = useState(null);
  const [uploadMode, setUploadMode] = useState("file"); // "file" | "url"
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState("");
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [videoTitle, setVideoTitle] = useState("");
  const [videoCaption, setVideoCaption] = useState("");
  const [videoUrl, setVideoUrl] = useState("https://example.com/videos/promo-jualan.mp4");
  const [videoDuration, setVideoDuration] = useState("30");
  const [videoStatus, setVideoStatus] = useState("PUBLISHED");
  const [videoProductIds, setVideoProductIds] = useState([]);

  const loadData = async () => {
    try {
      const [prods, lives, videos] = await Promise.all([
        api.getProducts(DEFAULT_SELLER_ID),
        api.getLiveSessions(null),
        api.getShortVideos(DEFAULT_SELLER_ID),
      ]);
      setProducts(prods);
      setLiveSessions(lives);
      setShortVideos(videos);
      setIsBackendOnline(true);
      const productIds = new Set(prods.map((product) => product.id));
      setLiveProductIds((prev) => {
        const current = prev.filter((id) => productIds.has(id));
        return current.length ? current : prods[0] ? [prods[0].id] : [];
      });
      setVideoProductIds((prev) => {
        const current = prev.filter((id) => productIds.has(id));
        return current.length ? current : prods[0] ? [prods[0].id] : [];
      });
      const currentlyLive = lives.find((s) => s.status === "LIVE" && s.sellerId === DEFAULT_SELLER_ID);
      if (currentlyLive) {
        setActiveLiveStreamId((prev) => prev || currentlyLive.id);
      }
    } catch {
      setIsBackendOnline(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [refreshKey]);

  const streamingSession = liveSessions.find(
    (item) => item.id === activeLiveStreamId && item.status === "LIVE"
  );
  const activeLiveSessionId = streamingSession?.id || "";
  const activeLiveStreamKey = streamingSession?.streamKey || "";

  useEffect(() => {
    const stream = mediaStreamRef.current;
    if (!activeLiveSessionId || !cameraActive || !stream || !activeLiveStreamKey) return undefined;
    let stopped = false;
    let cursor = 0;
    const peerId = "*";
    const pendingCandidates = new Map();
    const connections = hostPeersRef.current;

    const send = (viewerId, type, payload) => api.postStreamSignal(activeLiveSessionId, {
      peerId: viewerId, from: "host", type, payload, streamKey: activeLiveStreamKey,
    }).catch(() => {});

    const processSignals = async () => {
      while (!stopped) {
        try {
          const signals = await api.getStreamSignals(activeLiveSessionId, "host", peerId, cursor, activeLiveStreamKey);
          for (const signal of signals) {
            cursor = Math.max(cursor, signal.id);
            if (signal.type === "leave") {
              connections.get(signal.peerId)?.close();
              connections.delete(signal.peerId);
              continue;
            }
            if (signal.type === "offer") {
              connections.get(signal.peerId)?.close();
              const connection = new RTCPeerConnection({ iceServers: getWebRtcIceServers() });
              connections.set(signal.peerId, connection);
              stream.getTracks().forEach((track) => connection.addTrack(track, stream));
              connection.onicecandidate = (event) => {
                if (event.candidate) send(signal.peerId, "candidate", event.candidate.toJSON());
              };
              await connection.setRemoteDescription(signal.payload);
              const answer = await connection.createAnswer();
              await connection.setLocalDescription(answer);
              await send(signal.peerId, "answer", connection.localDescription);
              const queued = pendingCandidates.get(signal.peerId) || [];
              for (const candidate of queued) await connection.addIceCandidate(candidate);
              pendingCandidates.delete(signal.peerId);
            } else if (signal.type === "candidate") {
              const connection = connections.get(signal.peerId);
              if (connection?.remoteDescription) await connection.addIceCandidate(signal.payload);
              else pendingCandidates.set(signal.peerId, [...(pendingCandidates.get(signal.peerId) || []), signal.payload]);
            }
          }
        } catch {
          await new Promise((resolve) => setTimeout(resolve, 900));
        }
        if (!stopped) await new Promise((resolve) => setTimeout(resolve, 350));
      }
    };
    processSignals();
    return () => {
      stopped = true;
      connections.forEach((connection) => connection.close());
      connections.clear();
    };
  }, [activeLiveSessionId, activeLiveStreamKey, cameraActive]);

  // Attach active MediaStream whenever preview element mounts/updates
  useEffect(() => {
    if (videoPreviewRef.current && mediaStreamRef.current) {
      videoPreviewRef.current.srcObject = mediaStreamRef.current;
    }
  }, [cameraActive, activeTab]);

  // Stop camera & timers on unmount
  useEffect(() => {
    return () => {
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // --- Camera API Helpers ---
  const stopCamera = () => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (videoPreviewRef.current) {
      videoPreviewRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  const startCamera = async (mode = facingMode) => {
    setCameraError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Browser ini tidak mendukung Camera API (getUserMedia).");
      return null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
    }

    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: mode },
          audio: true,
        });
      } catch {
        // Fallback to video-only if microphone is unavailable/denied
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: mode },
          audio: false,
        });
      }

      mediaStreamRef.current = stream;
      if (videoPreviewRef.current) {
        videoPreviewRef.current.srcObject = stream;
      }
      setCameraActive(true);
      return stream;
    } catch (err) {
      setCameraError(
        err?.name === "NotAllowedError"
          ? "Izin kamera ditolak. Aktifkan izin kamera di browser untuk mulai live atau merekam video."
          : `Gagal mengakses kamera: ${err?.message || "Perangkat kamera tidak ditemukan."}`
      );
      setCameraActive(false);
      return null;
    }
  };

  const handleSwitchCamera = async () => {
    const nextMode = facingMode === "user" ? "environment" : "user";
    setFacingMode(nextMode);
    if (cameraActive) {
      await startCamera(nextMode);
    }
  };

  const handleStartRecording = async () => {
    setCameraError("");
    let stream = mediaStreamRef.current;
    if (!stream) {
      stream = await startCamera();
    }
    if (!stream) return;

    if (typeof MediaRecorder === "undefined") {
      setCameraError("Browser ini tidak mendukung MediaRecorder untuk merekam video.");
      return;
    }

    recordedChunksRef.current = [];
    const preferredTypes = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"];
    const mimeType = preferredTypes.find((type) => MediaRecorder.isTypeSupported?.(type));

    try {
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      let seconds = 0;
      setRecordingSeconds(0);
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      recordTimerRef.current = setInterval(() => {
        seconds += 1;
        setRecordingSeconds(seconds);
      }, 1000);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        if (recordTimerRef.current) {
          clearInterval(recordTimerRef.current);
          recordTimerRef.current = null;
        }
        setIsRecording(false);
        const blob = new Blob(recordedChunksRef.current, { type: mimeType || "video/webm" });
        if (blob.size > 0) {
          const blobUrl = URL.createObjectURL(blob);
          const recordedFile = new File([blob], `live-short-${Date.now()}.webm`, {
            type: blob.type || "video/webm",
          });
          setRecordedVideoUrl(blobUrl);
          setVideoPreviewUrl(blobUrl);
          setVideoFile(recordedFile);
          setUploadMode("file");
          setVideoUrl(blobUrl);
          setVideoDuration(String(Math.max(1, seconds)));
          setVideoMsg({
            type: "success",
            text: `Rekaman kamera selesai (${Math.max(1, seconds)} detik). Siap diupload ke Storage!`,
          });
        }
      };

      recorder.start(250);
      setIsRecording(true);
    } catch (err) {
      setCameraError(`Gagal memulai rekaman: ${err?.message || "Unknown error"}`);
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
  };

  const handleSelectVideoFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const blobUrl = URL.createObjectURL(file);
    setRecordedVideoUrl(blobUrl);
    setVideoUrl(blobUrl);
    if (!videoTitle.trim()) {
      setVideoTitle(file.name.replace(/\.[^/.]+$/, ""));
    }
    const probe = document.createElement("video");
    probe.preload = "metadata";
    probe.onloadedmetadata = () => {
      if (Number.isFinite(probe.duration) && probe.duration > 0) {
        setVideoDuration(String(Math.min(300, Math.max(1, Math.round(probe.duration)))));
      }
    };
    probe.src = blobUrl;
    setVideoMsg({ type: "success", text: `File "${file.name}" dipilih dan siap diupload.` });
  };

  // --- Live Session CRUD ---
  const resetLiveForm = () => {
    setEditingLiveId(null);
    setLiveTitle("");
    setLiveDesc("");
  };

  const handleSaveLive = async (e) => {
    e.preventDefault();
    if (!liveTitle.trim()) return;
    try {
      if (editingLiveId) {
        await api.updateLiveSession(editingLiveId, {
          title: liveTitle.trim(),
          description: liveDesc.trim(),
        });
        setLiveMsg({ type: "success", text: "Sesi live berhasil diperbarui." });
      } else {
        await api.createLiveSession({
          sellerId: DEFAULT_SELLER_ID,
          title: liveTitle.trim(),
          description: liveDesc.trim(),
          productIds: liveProductIds,
        });
        setLiveMsg({ type: "success", text: "Sesi live baru berhasil dibuat." });
      }
      resetLiveForm();
      await loadData();
      onLiveSessionsChanged?.();
    } catch (err) {
      setLiveMsg({ type: "error", text: err.message });
    }
  };

  const handleEditLive = (session) => {
    setEditingLiveId(session.id);
    setLiveTitle(session.title);
    setLiveDesc(session.description || "");
  };

  const handleToggleLiveStatus = async (session) => {
    const nextStatus = session.status === "LIVE" ? "ENDED" : "LIVE";
    try {
      if (nextStatus === "LIVE" && !cameraActive) {
        const stream = await startCamera();
        if (!stream) return;
      }
      await api.updateLiveStatus(session.id, nextStatus);
      setActiveLiveStreamId(nextStatus === "LIVE" ? session.id : null);
      if (nextStatus === "ENDED" && activeLiveStreamId === session.id) {
        stopCamera();
      }
      await loadData();
      onLiveSessionsChanged?.();
      setLiveMsg({
        type: "success",
        text:
          nextStatus === "LIVE"
            ? isEn
              ? "Live stream started with camera!"
              : "Siaran live dimulai dengan kamera!"
            : isEn
              ? "Live session ended and removed automatically."
              : "Sesi live telah diakhiri dan dihapus otomatis.",
      });
    } catch (err) {
      setLiveMsg({ type: "error", text: err.message });
    }
  };

  const handleDeleteLive = async (id) => {
    try {
      await api.deleteLiveSession(id);
      if (editingLiveId === id) resetLiveForm();
      if (activeLiveStreamId === id) setActiveLiveStreamId(null);
      await loadData();
      onLiveSessionsChanged?.();
      setLiveMsg({ type: "success", text: "Sesi live dihapus." });
    } catch (err) {
      setLiveMsg({ type: "error", text: err.message });
    }
  };

  // --- Short Video CRUD ---
  const resetVideoForm = () => {
    setEditingVideoId(null);
    setVideoFile(null);
    setVideoPreviewUrl("");
    setVideoTitle("");
    setVideoCaption("");
    setVideoUrl("https://example.com/videos/promo-jualan.mp4");
    setVideoDuration("30");
    setVideoStatus("PUBLISHED");
    setVideoProductIds([]);
    setRecordedVideoUrl("");
  };

  const handleVideoFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setVideoFile(file);
    setVideoPreviewUrl(file ? URL.createObjectURL(file) : "");
    if (file && !videoTitle.trim()) {
      setVideoTitle(file.name.replace(/\.[^/.]+$/, ""));
    }
  };

  const handleSaveVideo = async (e) => {
    e.preventDefault();
    if (!videoTitle.trim()) return;
    setUploadingVideo(true);
    try {
      if (editingVideoId) {
        await api.updateShortVideo(editingVideoId, {
          affiliateProductIds: videoProductIds,
          title: videoTitle.trim(),
          caption: videoCaption.trim(),
          videoUrl: videoUrl.trim(),
          durationSeconds: Number(videoDuration) || 30,
          status: videoStatus,
        });
        setVideoMsg({ type: "success", text: "Video penjualan berhasil diperbarui." });
      } else if (uploadMode === "file") {
        if (!videoFile) {
          setVideoMsg({ type: "error", text: "Pilih file video (.mp4/.webm/.mov) atau rekam kamera dulu." });
          return;
        }
        const formData = new FormData();
        formData.append("video", videoFile);
        formData.append("sellerId", DEFAULT_SELLER_ID);
        formData.append("affiliateProductIds", JSON.stringify(videoProductIds));
        formData.append("title", videoTitle.trim());
        formData.append("caption", videoCaption.trim());
        formData.append("durationSeconds", String(Number(videoDuration) || 30));
        formData.append("status", videoStatus);

        const created = await api.uploadShortVideoFile(formData);
        setVideoMsg({
          type: "success",
          text: `Video Shorts berhasil diupload ke ${created.storage === "SUPABASE" ? "Supabase Storage" : "penyimpanan lokal"}!`,
        });
      } else {
        await api.createShortVideo({
          sellerId: DEFAULT_SELLER_ID,
          affiliateProductIds: videoProductIds,
          title: videoTitle.trim(),
          caption: videoCaption.trim(),
          videoUrl: videoUrl.trim(),
          durationSeconds: Number(videoDuration) || 30,
          status: videoStatus,
        });
        setVideoMsg({ type: "success", text: "Video penjualan berhasil diupload." });
      }
      resetVideoForm();
      await loadData();
    } catch (err) {
      setVideoMsg({ type: "error", text: err.message });
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleEditVideo = (video) => {
    setEditingVideoId(video.id);
    setVideoTitle(video.title);
    setVideoCaption(video.caption || "");
    setVideoUrl(video.videoUrl);
    setVideoDuration(String(video.durationSeconds || 30));
    setVideoStatus(video.status);
    const linkedProductIds = video.affiliateProductIds || (video.productId ? [video.productId] : []);
    setVideoProductIds(linkedProductIds.filter((id) => products.some((product) => product.id === id)));
  };

  const handleLikeVideo = async (videoId) => {
    try {
      await api.likeShortVideo(videoId);
      await loadData();
    } catch (err) {
      setVideoMsg({ type: "error", text: err.message });
    }
  };

  const handleDeleteVideo = async (id) => {
    try {
      await api.deleteShortVideo(id);
      if (editingVideoId === id) resetVideoForm();
      await loadData();
      setVideoMsg({ type: "success", text: "Video penjualan dihapus." });
    } catch (err) {
      setVideoMsg({ type: "error", text: err.message });
    }
  };

  const activeLiveSession = liveSessions.find((s) => s.id === activeLiveStreamId || s.status === "LIVE");

  return (
    <section id="live-video-section" className="toco-section">
      {!isBackendOnline && (
        <div className="toco-offline-banner" style={{ marginBottom: "14px" }}>
          Backend belum terhubung (`http://localhost:3000`). Jalankan `npm run dev` di folder
          `backend-marketplace` agar CRUD Live & Video tersimpan ke database.
        </div>
      )}

      <div className="toco-section-header">
        <div>
          <div className="toco-eyebrow">{isEn ? "CAMERA STUDIO â€¢ LIVE STREAMING & VIDEO UPLOAD" : "STUDIO KAMERA â€¢ LIVE STREAMING & UPLOAD VIDEO"}</div>
          <h2 className="toco-section-title">{isEn ? "Live Streaming & Camera Video Upload" : "Live Streaming & Upload Video Kamera"}</h2>
          <p className="toco-section-sub">
            {isEn
              ? "One unified studio to host live streams and record or upload product videos using the Camera API."
              : "Satu menu terpadu untuk siaran live dan merekam atau mengupload video penjualan menggunakan Camera API."}
          </p>
        </div>

        <div className="toco-mode-tabs">
          <button
            type="button"
            className={activeTab === "live" ? "active" : ""}
            onClick={() => setActiveTab("live")}
          >
            ðŸ”´ {isEn ? "Live Streaming" : "Live Streaming"} ({liveSessions.length})
          </button>
          <button
            type="button"
            className={activeTab === "video" ? "active" : ""}
            onClick={() => setActiveTab("video")}
          >
            ðŸŽ¬ {isEn ? "Upload & Record Video" : "Upload & Rekam Video"} ({shortVideos.length})
          </button>
        </div>
      </div>

      {/* PANEL KAMERA TERPADU (Camera API) */}
      <div className="toco-camera-studio">
        <div className="toco-camera-stage">
          {cameraActive ? (
            <video
              ref={videoPreviewRef}
              autoPlay
              muted
              playsInline
              className="toco-camera-video"
            />
          ) : (
            <div className="toco-camera-placeholder">
              <span style={{ fontSize: "34px" }}>ðŸ“·</span>
              <strong>{isEn ? "Camera is off" : "Kamera belum aktif"}</strong>
              <p>{isEn ? "Turn on camera to preview Live Streaming or record Short Videos." : "Nyalakan kamera untuk preview Live Streaming atau merekam Video Penjualan."}</p>
            </div>
          )}

          {activeTab === "live" && activeLiveSession && cameraActive && (
            <div className="toco-camera-overlay">
              <span className="toco-status-badge live">â— LIVE â€¢ {activeLiveSession.title}</span>
              <span className="toco-viewer-badge">ðŸ‘ {activeLiveSession.viewerCount}</span>
            </div>
          )}

          {isRecording && (
            <div className="toco-camera-overlay">
              <span className="toco-status-badge live">âº MEREKAM â€¢ {recordingSeconds}d</span>
            </div>
          )}
        </div>

        <div className="toco-camera-controls">
          <div className="toco-btn-row">
            {!cameraActive ? (
              <button type="button" className="toco-btn-yellow" onClick={() => startCamera()}>
                ðŸ“· Nyalakan Kamera
              </button>
            ) : (
              <button type="button" className="toco-btn-outline" onClick={stopCamera}>
                â¹ Matikan Kamera
              </button>
            )}
            <button type="button" className="toco-btn-outline" onClick={handleSwitchCamera}>
              ðŸ”„ Kamera ({facingMode === "user" ? "Depan" : "Belakang"})
            </button>

            {activeTab === "video" && (
              <>
                {!isRecording ? (
                  <button type="button" className="toco-btn-dark" onClick={handleStartRecording}>
                    âº Rekam Video
                  </button>
                ) : (
                  <button type="button" className="toco-btn-danger" onClick={handleStopRecording}>
                    â¹ Stop Rekam ({recordingSeconds}d)
                  </button>
                )}
                <label className="toco-btn-outline toco-file-btn">
                  ðŸ“ Pilih File / Kamera HP
                  <input type="file" accept="video/*" capture="environment" onChange={handleSelectVideoFile} hidden />
                </label>
              </>
            )}
          </div>

          {cameraError && <div className="studio-alert error">{cameraError}</div>}

          {activeTab === "video" && recordedVideoUrl && (
            <div className="toco-recorded-box">
              <small>Preview hasil rekaman / file terpilih (siap diupload):</small>
              <video src={recordedVideoUrl} controls playsInline className="toco-recorded-player" />
            </div>
          )}
        </div>
      </div>

      {/* TAB 1: LIVE STREAMING */}
      {activeTab === "live" && (
        <div style={{ marginTop: "18px" }}>
          {liveMsg.text && (
            <div className={`studio-alert ${liveMsg.type === "error" ? "error" : "success"}`}>
              {liveMsg.text}
            </div>
          )}

          <div className="toco-crud-split">
            <form className="toco-ai-form" onSubmit={handleSaveLive}>
              <h3 className="toco-subblock-title">
                {editingLiveId
                  ? isEn ? "Edit Live Session" : "Edit Sesi Live"
                  : isEn ? "Create New Live Session" : "Buat Sesi Live Baru"}
              </h3>
              <label className="toco-field">
                <span>{isEn ? "Live Stream Title" : "Judul Live Streaming"}</span>
                <input
                  type="text"
                  placeholder={isEn ? "e.g., Afternoon Promo Live" : "Misal: Live Promo Sore"}
                  value={liveTitle}
                  onChange={(e) => setLiveTitle(e.target.value)}
                  required
                />
              </label>
              <label className="toco-field">
                <span>{isEn ? "Short Description" : "Deskripsi Singkat"}</span>
                <input
                  type="text"
                  placeholder={isEn ? "Promo info or live topic..." : "Info promo atau topik live..."}
                  value={liveDesc}
                  onChange={(e) => setLiveDesc(e.target.value)}
                />
              </label>
              {!editingLiveId && (
                <label className="toco-field">
                  <span>{isEn ? "Pin Product" : "Sematkan (Pin) Barang Jualan"}</span>
                  <div className="option-row">
                    {products.map((product) => (
                      <label key={product.id} className="opt-btn">
                        <input
                          type="checkbox"
                          checked={liveProductIds.includes(product.id)}
                          onChange={(event) => setLiveProductIds((current) => event.target.checked
                            ? [...current, product.id]
                            : current.filter((id) => id !== product.id))}
                        />
                        {product.title} ({formatRupiah(product.price)})
                      </label>
                    ))}
                    {products.length === 0 && <small>{isEn ? "No products available" : "Belum ada produk"}</small>}
                  </div>
                </label>
              )}
              <div className="toco-btn-row">
                <button type="submit" className="toco-btn-yellow">
                  {editingLiveId
                    ? isEn ? "ðŸ’¾ Save Live Session" : "ðŸ’¾ Simpan Sesi Live"
                    : isEn ? "ðŸ”´ + Create Live Session" : "ðŸ”´ + Buat Sesi Live"}
                </button>
                {editingLiveId && (
                  <button type="button" className="toco-btn-outline" onClick={resetLiveForm}>
                    {isEn ? "Cancel" : "Batal"}
                  </button>
                )}
              </div>
            </form>

            <div>
              <h3 className="toco-subblock-title">
                {isEn ? `Live Sessions (${liveSessions.length})` : `Daftar Sesi Live (${liveSessions.length})`}
              </h3>
              <div className="toco-card-grid">
                {liveSessions.map((session) => {
                  const pinned = session.products?.find((p) => p.isPinned)?.product || session.products?.[0]?.product;
                  const isMySession = session.sellerId === DEFAULT_SELLER_ID;
                  return (
                    <article key={session.id} className="toco-live-card">
                      <div className="toco-live-cover">
                        <span className={`toco-status-badge ${session.status.toLowerCase()}`}>
                          {session.status === "LIVE" ? "â— LIVE" : session.status}
                        </span>
                        <span className="toco-viewer-badge">ðŸ‘ {session.viewerCount}</span>
                        <div className="toco-live-play">â–¶</div>
                      </div>

                      <div className="toco-card-body">
                        <h4 className="toco-card-title">{session.title}</h4>
                        <p className="toco-card-meta">Toko: {session.seller?.storeName || session.seller?.name || "Penjual"}{isMySession ? " (Toko Anda)" : " (Kompetitor)"}</p>
                        {session.seller?.storeAddress && (
                          <p className="toco-card-meta">ðŸ“ {session.seller.storeAddress}</p>
                        )}
                        <p className="toco-card-meta">
                          {isMySession ? <>Stream Key: <code>{session.streamKey}</code></> : ""}
                        </p>
                        {pinned && (
                          <div className="toco-pinned-product">
                            <span>ðŸ“Œ {pinned.title}</span>
                            <strong>{formatRupiah(pinned.price)}</strong>
                          </div>
                        )}
                        <div className="toco-card-footer">
                          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                            {isMySession && <button
                              type="button"
                              className={session.status === "LIVE" ? "toco-btn-outline" : "toco-btn-dark"}
                              onClick={() => handleToggleLiveStatus(session)}
                            >
                              {session.status === "LIVE"
                                ? isEn ? "End & Delete" : "Akhiri"
                                : isEn ? "Start Live" : "Mulai Live"}
                            </button>}
                            <button
                              type="button"
                              className="toco-btn-yellow"
                              onClick={() => setOpenLiveRoomSession(session)}
                            >
                              ðŸŽ¥ {isEn ? "Live Room" : "Ruang Live"}
                            </button>
                          </div>
                          {isMySession && <div className="studio-actions">
                            <button type="button" onClick={() => handleEditLive(session)}>
                              Edit
                            </button>
                            <button type="button" className="danger" onClick={() => handleDeleteLive(session.id)}>
                              Hapus
                            </button>
                          </div>}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: UPLOAD VIDEO PENJUALAN */}
      {activeTab === "video" && (
        <div style={{ marginTop: "18px" }}>
          {videoMsg.text && (
            <div className={`studio-alert ${videoMsg.type === "error" ? "error" : "success"}`}>
              {videoMsg.text}
            </div>
          )}

          <div className="toco-crud-split">
            <form className="toco-ai-form" onSubmit={handleSaveVideo}>
              <h3 className="toco-subblock-title">
                {editingVideoId
                  ? isEn ? "Edit Short Video" : "Edit Video Penjualan"
                  : isEn ? "Upload New Short Video" : "Upload Video Penjualan Baru"}
              </h3>
              {!editingVideoId && (
                <div className="studio-subtabs" style={{ marginBottom: 4 }}>
                  <button
                    type="button"
                    className={uploadMode === "file" ? "active" : ""}
                    onClick={() => setUploadMode("file")}
                  >
                    ðŸ“ {isEn ? "Upload Video File" : "Upload File Video"}
                  </button>
                  <button
                    type="button"
                    className={uploadMode === "url" ? "active" : ""}
                    onClick={() => setUploadMode("url")}
                  >
                    ðŸ”— {isEn ? "Use Video URL" : "Pakai Link URL"}
                  </button>
                </div>
              )}

              <label className="toco-field">
                <span>{isEn ? "Short Video Title" : "Judul Video Shorts"}</span>
                <input
                  type="text"
                  placeholder={isEn ? "e.g., 30-Sec Product Review" : "Misal: Review Produk 30 Detik"}
                  value={videoTitle}
                  onChange={(e) => setVideoTitle(e.target.value)}
                  required
                />
              </label>

              {!editingVideoId && uploadMode === "file" ? (
                <label className="toco-field">
                  <span>{isEn ? "Choose Video File (MP4 / WebM / MOV, max 50MB)" : "Pilih File Video (MP4 / WebM / MOV, maks 50MB)"}</span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,video/*"
                    onChange={handleVideoFileChange}
                  />
                  {videoPreviewUrl && (
                    <video
                      src={videoPreviewUrl}
                      controls
                      muted
                      className="toco-shorts-preview"
                    />
                  )}
                </label>
              ) : (
                <label className="toco-field">
                  <span>URL Video</span>
                  <input
                    type="url"
                    placeholder="https://example.com/video.mp4"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    required
                  />
                </label>
              )}
              <div className="toco-field-row">
                <label className="toco-field">
                  <span>{isEn ? "Duration (seconds)" : "Durasi (detik)"}</span>
                  <input
                    type="number"
                    min={1}
                    max={300}
                    value={videoDuration}
                    onChange={(e) => setVideoDuration(e.target.value)}
                  />
                </label>
                <label className="toco-field">
                  <span>Status</span>
                  <select value={videoStatus} onChange={(e) => setVideoStatus(e.target.value)}>
                    <option value="PUBLISHED">PUBLISHED</option>
                    <option value="DRAFT">DRAFT</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                </label>
              </div>
              <label className="toco-field">
                <span>{isEn ? "Affiliate Products (select multiple)" : "Produk Affiliate (bisa pilih banyak)"}</span>
                <div className="option-row">
                  {products.map((product) => (
                    <label key={product.id} className="opt-btn">
                      <input
                        type="checkbox"
                        checked={videoProductIds.includes(product.id)}
                        onChange={(event) => setVideoProductIds((current) => event.target.checked
                          ? [...current, product.id]
                          : current.filter((id) => id !== product.id))}
                      />
                      {product.title} ({formatRupiah(product.price)})
                    </label>
                  ))}
                  {products.length === 0 && <small>{isEn ? "No products available" : "Belum ada produk"}</small>}
                </div>
              </label>
              <label className="toco-field">
                <span>Caption</span>
                <input
                  type="text"
                  placeholder="Caption promosi..."
                  value={videoCaption}
                  onChange={(e) => setVideoCaption(e.target.value)}
                />
              </label>
              <div className="toco-btn-row">
                <button type="submit" className="toco-btn-yellow" disabled={uploadingVideo}>
                  {uploadingVideo
                    ? "Mengupload video..."
                    : editingVideoId
                      ? "ðŸ’¾ Simpan Video"
                      : "ðŸŽ¬ + Upload Video Shorts"}
                </button>
                {editingVideoId && (
                  <button type="button" className="toco-btn-outline" onClick={resetVideoForm}>
                    Batal
                  </button>
                )}
              </div>
            </form>

            <div>
              <h3 className="toco-subblock-title">Feed Video Shorts ({shortVideos.length})</h3>
              <div className="toco-shorts-grid">
                {shortVideos.map((video) => (
                  <article key={video.id} className="toco-shorts-card">
                    <div className="toco-shorts-player-wrap">
                      <video
                        src={video.videoUrl}
                        controls
                        playsInline
                        loop
                        preload="metadata"
                        className="toco-shorts-player"
                      />
                      <span className="toco-duration-badge">{video.durationSeconds || 30}s</span>
                      <span className="toco-video-status">{video.status}</span>

                      {(video.affiliateProducts?.length ? video.affiliateProducts : video.product ? [video.product] : []).map((product) => (
                        <button
                          key={product.id}
                          type="button"
                          className="toco-keranjang-kuning"
                          onClick={() => onSelectProduct?.(product)}
                          title="Klik untuk beli produk ini"
                        >
                          <span className="kk-bag" aria-hidden="true">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 1.9-1.4L21 8H6" />
                              <circle cx="10" cy="20" r="1" />
                              <circle cx="18" cy="20" r="1" />
                            </svg>
                          </span>
                          <span className="kk-info">
                            <strong>{product.title}</strong>
                            <small>{formatRupiah(product.price)} · Beli Sekarang</small>
                          </span>
                        </button>
                      ))}                    </div>

                    <div className="toco-card-body">
                      <h4 className="toco-card-title">{video.title}</h4>
                      {video.seller?.storeName && (
                        <p className="toco-card-meta">
                          ðŸª {video.seller.storeName}
                          {video.seller.storeAddress ? ` â€¢ ðŸ“ ${video.seller.storeAddress}` : ""}
                        </p>
                      )}
                      {video.caption && <p className="toco-card-desc">{video.caption}</p>}
                      <div className="toco-card-footer">
                        <button
                          type="button"
                          className="toco-btn-outline"
                          onClick={() => handleLikeVideo(video.id)}
                        >
                          â¤ï¸ {video.likeCount}
                        </button>
                        <div className="studio-actions">
                          <button type="button" onClick={() => handleEditVideo(video)}>
                            Edit
                          </button>
                          <button type="button" className="danger" onClick={() => handleDeleteVideo(video.id)}>
                            Hapus
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {openLiveRoomSession && (
        <TikTokLiveRoomModal
          session={openLiveRoomSession}
          hostStream={openLiveRoomSession.sellerId === DEFAULT_SELLER_ID ? mediaStreamRef.current : null}
          isHost={openLiveRoomSession.sellerId === DEFAULT_SELLER_ID}
          currentUsername={currentUsername}
          onClose={() => setOpenLiveRoomSession(null)}
          onSelectProduct={onSelectProduct}
          onSessionUpdated={loadData}
        />
      )}
    </section>
  );
}
