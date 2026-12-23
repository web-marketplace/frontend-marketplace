const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
export let DEFAULT_SELLER_ID = import.meta.env.VITE_SELLER_ID || "";
export function setActiveSellerId(id) {
  if (id) DEFAULT_SELLER_ID = id;
}

export function getWebRtcIceServers() {
  try {
    const configured = import.meta.env.VITE_WEBRTC_ICE_SERVERS;
    return configured ? JSON.parse(configured) : [{ urls: "stun:stun.l.google.com:19302" }];
  } catch {
    return [{ urls: "stun:stun.l.google.com:19302" }];
  }
}

export function getFollowerKey() {
  try {
    let key = localStorage.getItem("toco_follower_key");
    if (!key) {
      key = `buyer_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem("toco_follower_key", key);
    }
    return key;
  } catch {
    return "buyer_guest";
  }
}

async function request(path, options = {}) {
  const { headers: customHeaders, ...restOptions } = options;
  const res = await fetch(`${API_BASE}${path}`, {
    ...restOptions,
    headers: {
      "Content-Type": "application/json",
      ...(customHeaders || {}),
    },
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload?.success) {
    const message = payload?.error?.message || `HTTP ${res.status}`;
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }
  return payload.data;
}

export const api = {
  getSellers: () => request("/sellers"),
  createSeller: (body) => request("/sellers", { method: "POST", body: JSON.stringify(body) }),
  updateSeller: (id, body) =>
    request(`/sellers/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(body) }),
  // Products (CRUD + Reviews & Store Trust)
  getProducts: (sellerId = DEFAULT_SELLER_ID) =>
    request(sellerId ? `/products?sellerId=${encodeURIComponent(sellerId)}` : "/products"),
  getProductReviews: (productId) =>
    request(`/products/${encodeURIComponent(productId)}/reviews`),
  createProductReview: (productId, body) =>
    request(`/products/${encodeURIComponent(productId)}/reviews`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  createProduct: (body) =>
    request("/products", { method: "POST", body: JSON.stringify(body) }),
  updateProduct: (id, body) =>
    request(`/products/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteProduct: (id) =>
    request(`/products/${id}`, { method: "DELETE" }),

  // 1. Live Sessions (CRUD)
  getLiveSessions: (sellerId = DEFAULT_SELLER_ID) =>
    request(sellerId ? `/live-sessions?sellerId=${encodeURIComponent(sellerId)}` : "/live-sessions"),
  getLiveSession: (id) =>
    request(`/live-sessions/${encodeURIComponent(id)}`),
  createLiveSession: (body) =>
    request("/live-sessions", { method: "POST", body: JSON.stringify(body) }),
  updateLiveSession: (id, body) =>
    request(`/live-sessions/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  updateLiveStatus: (id, status) =>
    request(`/live-sessions/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  deleteLiveSession: (id) =>
    request(`/live-sessions/${id}`, { method: "DELETE" }),
  likeLiveSession: (id) =>
    request(`/live-sessions/${id}/like`, { method: "POST" }),
  getLiveComments: (id) =>
    request(`/live-sessions/${id}/comments`),
  getStreamSignals: (id, role, peerId, after = 0, streamKey = "") => {
    const query = new URLSearchParams({ role, peerId, after: String(after) });
    if (role === "host") query.set("streamKey", streamKey);
    return request(`/live-sessions/${id}/stream/signals?${query}`);
  },
  postStreamSignal: (id, signal) =>
    request(`/live-sessions/${id}/stream/signals`, { method: "POST", body: JSON.stringify(signal) }),
  postLiveComment: (id, body) =>
    request(`/live-sessions/${id}/comments`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  pinLiveProduct: (liveSessionId, productId) =>
    request(`/live-sessions/${liveSessionId}/products/${productId}`, {
      method: "PATCH",
      body: JSON.stringify({ isPinned: true }),
    }),
  unpinLiveProduct: (liveSessionId, productId) =>
    request(`/live-sessions/${liveSessionId}/products/${productId}`, {
      method: "PATCH",
      body: JSON.stringify({ isPinned: false }),
    }),

  // Follow Seller / Store
  getFollowStatus: (sellerId = DEFAULT_SELLER_ID, followerKey = getFollowerKey()) =>
    request(`/sellers/${encodeURIComponent(sellerId)}/follow-status?followerKey=${encodeURIComponent(followerKey)}`),
  followSeller: (sellerId = DEFAULT_SELLER_ID, followerKey = getFollowerKey()) =>
    request(`/sellers/${encodeURIComponent(sellerId)}/follow`, {
      method: "POST",
      body: JSON.stringify({ followerKey }),
    }),
  unfollowSeller: (sellerId = DEFAULT_SELLER_ID, followerKey = getFollowerKey()) =>
    request(`/sellers/${encodeURIComponent(sellerId)}/follow?followerKey=${encodeURIComponent(followerKey)}`, {
      method: "DELETE",
    }),

  // 2. Short Videos (CRUD)
  getShortVideos: (sellerId = DEFAULT_SELLER_ID) =>
    request(`/short-videos?sellerId=${encodeURIComponent(sellerId)}`),
  createShortVideo: (body) =>
    request("/short-videos", { method: "POST", body: JSON.stringify(body) }),
  uploadShortVideoFile: async (formData) => {
    const res = await fetch(`${API_BASE}/short-videos/upload`, {
      method: "POST",
      body: formData,
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok || !payload?.success) {
      const message = payload?.error?.message || `HTTP ${res.status}`;
      throw new Error(message);
    }
    return payload.data;
  },
  updateShortVideo: (id, body) =>
    request(`/short-videos/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  likeShortVideo: (id) =>
    request(`/short-videos/${id}/like`, { method: "POST" }),
  deleteShortVideo: (id) =>
    request(`/short-videos/${id}`, { method: "DELETE" }),

  // 3. Flash Sale (CRUD + Items)
  getFlashSales: (sellerId = DEFAULT_SELLER_ID) =>
    request(`/flash-sales?sellerId=${encodeURIComponent(sellerId)}`),
  createFlashSale: (body) =>
    request("/flash-sales", { method: "POST", body: JSON.stringify(body) }),
  updateFlashSale: (id, body) =>
    request(`/flash-sales/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteFlashSale: (id) =>
    request(`/flash-sales/${id}`, { method: "DELETE" }),
  addFlashSaleItem: (flashSaleId, body) =>
    request(`/flash-sales/${flashSaleId}/items`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateFlashSaleItem: (flashSaleId, itemId, body) =>
    request(`/flash-sales/${flashSaleId}/items/${itemId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  deleteFlashSaleItem: (flashSaleId, itemId) =>
    request(`/flash-sales/${flashSaleId}/items/${itemId}`, { method: "DELETE" }),
  claimFlashSaleItem: (flashSaleId, itemId, quantity = 1) =>
    request(`/flash-sales/${flashSaleId}/items/${itemId}/claim`, {
      method: "POST",
      body: JSON.stringify({ quantity }),
    }),

  // 4. AI Seller Assistant
  generateListingCopy: (body) =>
    request("/ai/listing-copy", { method: "POST", body: JSON.stringify(body) }),
  generatePriceRecommendation: (body) =>
    request("/ai/price-recommendation", { method: "POST", body: JSON.stringify(body) }),
  generateChatReply: (body) =>
    request("/ai/chat-reply", { method: "POST", body: JSON.stringify(body) }),
  consultAi: (body) =>
    request("/ai/consult", { method: "POST", body: JSON.stringify(body) }),
  getAiLogs: (sellerId = DEFAULT_SELLER_ID) =>
    request(`/ai/logs?sellerId=${encodeURIComponent(sellerId)}`),
  deleteAiLog: (id) =>
    request(`/ai/logs/${id}`, { method: "DELETE" }),

  // 5. User Auth & Feedback (Public submit + status check by ID + Admin-only list/manage)
  registerUser: (body) =>
    request("/auth/user/register", { method: "POST", body: JSON.stringify(body) }),
  loginUser: (body) =>
    request("/auth/user/login", { method: "POST", body: JSON.stringify(body) }),
  submitFeedback: (body) =>
    request("/feedback", { method: "POST", body: JSON.stringify(body) }),
  getFeedbackStatus: (id) =>
    request(`/feedback/status/${encodeURIComponent(id)}`),
  loginAdmin: (body) =>
    request("/auth/admin/login", { method: "POST", body: JSON.stringify(body) }),
  getAdminMe: (token) =>
    request("/auth/admin/me", { headers: { Authorization: `Bearer ${token}` } }),
  getFeedbackAdmin: (token) =>
    request("/feedback", { headers: { Authorization: `Bearer ${token}` } }),
  updateFeedbackStatusAdmin: (id, status, token) =>
    request(`/feedback/${id}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    }),
  deleteFeedbackAdmin: (id, token) =>
    request(`/feedback/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    }),

  // 6. Orders & Transfer Payment Verification
  createOrder: (body) =>
    request("/orders", { method: "POST", body: JSON.stringify(body) }),
  getOrderStatus: (id) =>
    request(`/orders/${encodeURIComponent(id)}/status`),
  submitTransferProof: (id, transferRef) =>
    request(`/orders/${encodeURIComponent(id)}/transfer-proof`, {
      method: "PATCH",
      body: JSON.stringify({ transferRef }),
    }),
  getOrders: (sellerId = "") =>
    request(sellerId ? `/orders?sellerId=${encodeURIComponent(sellerId)}` : "/orders"),
  confirmOrderPayment: (id) =>
    request(`/orders/${encodeURIComponent(id)}/confirm-payment`, { method: "PATCH" }),
  cancelOrder: (id) =>
    request(`/orders/${encodeURIComponent(id)}/cancel`, { method: "PATCH" }),
};
