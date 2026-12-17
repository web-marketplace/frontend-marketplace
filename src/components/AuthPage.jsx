import { useState } from "react";
import { api } from "../api/client";

const USERS_STORAGE_KEY = "tocoffee_registered_users";

function loadRegisteredUsers() {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRegisteredUsers(users) {
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  } catch {
    // ignore storage quota errors
  }
}

function GoogleIcon() {
  return (
    <svg className="auth-google-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.22 7.22 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1C6.23 6.88 8.88 4.77 12 4.77z"
      />
    </svg>
  );
}

export default function AuthPage({ onAuthSuccess, initialMode = "login" }) {
  const [mode, setMode] = useState(initialMode);

  // Login form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register form state
  const [regUsername, setRegUsername] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);

  // Feedback alerts
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Google account picker modal
  const [isGoogleModalOpen, setIsGoogleModalOpen] = useState(false);
  const [customGoogleName, setCustomGoogleName] = useState("");
  const [customGoogleEmail, setCustomGoogleEmail] = useState("");
  const [googleError, setGoogleError] = useState("");

  const switchMode = (nextMode, { clearAlerts = true } = {}) => {
    setMode(nextMode);
    if (clearAlerts) {
      setErrorMsg("");
      setInfoMsg("");
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");

    const normalizedEmail = loginEmail.trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes("@")) {
      setErrorMsg("Masukkan alamat e-mail yang valid.");
      return;
    }
    if (!loginPassword) {
      setErrorMsg("Password wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      const { token, user } = await api.loginUser({
        email: normalizedEmail,
        password: loginPassword,
      });
      onAuthSuccess({
        id: user.id,
        username: user.name,
        email: user.email,
        token,
        provider: "email",
      });
    } catch (err) {
      // Fallback check localStorage if user previously registered offline, else show backend error
      const users = loadRegisteredUsers();
      const matchedUser = users.find((u) => u.email.toLowerCase() === normalizedEmail);
      if (matchedUser && matchedUser.password === loginPassword) {
        onAuthSuccess({
          id: matchedUser.id,
          username: matchedUser.username,
          email: matchedUser.email,
          provider: matchedUser.provider || "email",
        });
        return;
      }
      setErrorMsg(err?.message || "Email atau password salah. Jika belum punya akun, silakan daftar di tab Register.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");

    const trimmedUsername = regUsername.trim();
    const normalizedEmail = regEmail.trim().toLowerCase();

    if (trimmedUsername.length < 3) {
      setErrorMsg("Username minimal terdiri dari 3 karakter.");
      return;
    }
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setErrorMsg("Masukkan alamat e-mail yang valid.");
      return;
    }
    if (regPassword.length < 6) {
      setErrorMsg("Password minimal terdiri dari 6 karakter.");
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setErrorMsg("Confirm password tidak cocok dengan password.");
      return;
    }

    setSubmitting(true);
    try {
      const { token, user } = await api.registerUser({
        name: trimmedUsername,
        email: normalizedEmail,
        password: regPassword,
      });
      onAuthSuccess({
        id: user.id,
        username: user.name,
        email: user.email,
        token,
        provider: "email",
      });
    } catch (err) {
      setErrorMsg(err?.message || "Gagal mendaftarkan akun.");
    } finally {
      setSubmitting(false);
    }
  };

  const completeGoogleAuth = async (account) => {
    const normalizedEmail = account.email.trim().toLowerCase();
    const displayName = account.username.trim() || normalizedEmail.split("@")[0];
    const googleSecret = `google-oauth-${normalizedEmail}`;

    let userPayload = null;
    try {
      const reg = await api.registerUser({
        name: displayName,
        email: normalizedEmail,
        password: googleSecret,
      });
      userPayload = { id: reg.user.id, username: reg.user.name, email: reg.user.email, token: reg.token };
    } catch {
      try {
        const log = await api.loginUser({ email: normalizedEmail, password: googleSecret });
        userPayload = { id: log.user.id, username: log.user.name, email: log.user.email, token: log.token };
      } catch {
        // Fallback local if email already registered with custom password
        userPayload = { id: `google-${Date.now()}`, username: displayName, email: normalizedEmail };
      }
    }

    setIsGoogleModalOpen(false);
    setCustomGoogleName("");
    setCustomGoogleEmail("");
    setGoogleError("");
    onAuthSuccess({
      ...userPayload,
      provider: "google",
    });
  };

  const handleCustomGoogleSubmit = (e) => {
    e.preventDefault();
    setGoogleError("");

    const normalizedEmail = customGoogleEmail.trim().toLowerCase();
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setGoogleError("Masukkan alamat e-mail Google yang valid.");
      return;
    }

    completeGoogleAuth({
      username: customGoogleName.trim() || normalizedEmail.split("@")[0],
      email: normalizedEmail,
    });
  };

  return (
    <div className="auth-shell">
      <div className="auth-layout">
        <section className="auth-hero-panel" aria-label="Tentang tocoffee">
          <div className="auth-brand-row">
            <span className="toco-brand-badge">toco</span>
            <span className="brand-title">tocoffee</span>
          </div>
          <span className="auth-eyebrow">MARKETPLACE &amp; SELLER HUB • 0% ADMIN</span>
          <h1 className="auth-hero-title">
            Satu akun untuk pesan kopi favorit, tonton live &amp; short video, hingga kelola toko.
          </h1>
          <p className="auth-hero-desc">
            Nikmati promo Flash Sale harian, konsultasi AI Seller, dan pengalaman belanja cepat tanpa biaya admin.
          </p>

          <ul className="auth-feature-list">
            <li>
              <span className="auth-feature-dot" aria-hidden="true" />
              <span>Akses cepat katalog kopi, camilan &amp; Flash Sale</span>
            </li>
            <li>
              <span className="auth-feature-dot" aria-hidden="true" />
              <span>Tonton Short &amp; Live dengan Keranjang Kuning instan</span>
            </li>
            <li>
              <span className="auth-feature-dot" aria-hidden="true" />
              <span>Masuk cepat dengan Email atau Akun Google</span>
            </li>
          </ul>
        </section>

        <main className="auth-card">
          <div className="auth-mode-tabs" role="tablist" aria-label="Pilih mode autentikasi">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={`auth-mode-tab ${mode === "login" ? "active" : ""}`}
              onClick={() => switchMode("login")}
            >
              Masuk (Login)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              className={`auth-mode-tab ${mode === "register" ? "active" : ""}`}
              onClick={() => switchMode("register")}
            >
              Daftar (Register)
            </button>
          </div>

          <div className="auth-card-head">
            <h2>{mode === "login" ? "Selamat Datang Kembali" : "Buat Akun tocoffee"}</h2>
            <p>
              {mode === "login"
                ? "Masukkan email dan password akunmu, atau lanjutkan dengan Google."
                : "Lengkapi data di bawah ini untuk mulai belanja dan berjualan di tocoffee."}
            </p>
          </div>

          {infoMsg && (
            <div className="auth-alert auth-alert-info" role="status">
              {infoMsg}
            </div>
          )}

          {errorMsg && (
            <div className="auth-alert auth-alert-error" role="alert">
              {errorMsg}
            </div>
          )}

          {mode === "login" ? (
            <form className="auth-form" onSubmit={handleLoginSubmit} noValidate>
              <div className="auth-field">
                <label htmlFor="login-email">Alamat E-mail</label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="nama@email.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  required
                />
              </div>

              <div className="auth-field">
                <label htmlFor="login-password">Password</label>
                <div className="auth-password-wrap">
                  <input
                    id="login-password"
                    type={showLoginPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Masukkan password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="auth-toggle-pw"
                    aria-pressed={showLoginPassword}
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                  >
                    {showLoginPassword ? "Sembunyikan" : "Lihat"}
                  </button>
                </div>
              </div>

              <button type="submit" className="auth-submit-btn">
                Masuk
              </button>

              <div className="auth-divider">
                <span>atau</span>
              </div>

              <button
                type="button"
                className="auth-google-btn"
                onClick={() => {
                  setGoogleError("");
                  setIsGoogleModalOpen(true);
                }}
              >
                <GoogleIcon />
                <span>Masuk dengan Google</span>
              </button>

              <p className="auth-switch-text">
                Belum pernah login atau belum punya akun?{" "}
                <button type="button" className="auth-link-btn" onClick={() => switchMode("register")}>
                  Daftar di sini
                </button>
              </p>
            </form>
          ) : (
            <form className="auth-form" onSubmit={handleRegisterSubmit} noValidate>
              <div className="auth-field">
                <label htmlFor="reg-username">Username</label>
                <input
                  id="reg-username"
                  type="text"
                  autoComplete="username"
                  placeholder="Contoh: user_coffee"
                  value={regUsername}
                  onChange={(e) => setRegUsername(e.target.value)}
                  required
                />
              </div>

              <div className="auth-field">
                <label htmlFor="reg-email">Alamat E-mail</label>
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  placeholder="nama@email.com"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  required
                />
              </div>

              <div className="auth-field">
                <label htmlFor="reg-password">Password</label>
                <div className="auth-password-wrap">
                  <input
                    id="reg-password"
                    type={showRegPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Minimal 6 karakter"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="auth-toggle-pw"
                    aria-pressed={showRegPassword}
                    onClick={() => setShowRegPassword((prev) => !prev)}
                  >
                    {showRegPassword ? "Sembunyikan" : "Lihat"}
                  </button>
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="reg-confirm-password">Confirm Password</label>
                <div className="auth-password-wrap">
                  <input
                    id="reg-confirm-password"
                    type={showRegConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Ulangi password"
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="auth-toggle-pw"
                    aria-pressed={showRegConfirmPassword}
                    onClick={() => setShowRegConfirmPassword((prev) => !prev)}
                  >
                    {showRegConfirmPassword ? "Sembunyikan" : "Lihat"}
                  </button>
                </div>
              </div>

              <button type="submit" className="auth-submit-btn">
                Register
              </button>

              <div className="auth-divider">
                <span>atau</span>
              </div>

              <button
                type="button"
                className="auth-google-btn"
                onClick={() => {
                  setGoogleError("");
                  setIsGoogleModalOpen(true);
                }}
              >
                <GoogleIcon />
                <span>Daftar dengan Google</span>
              </button>

              <p className="auth-switch-text">
                Sudah punya akun?{" "}
                <button type="button" className="auth-link-btn" onClick={() => switchMode("login")}>
                  Masuk sekarang
                </button>
              </p>
            </form>
          )}
        </main>
      </div>

      {isGoogleModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsGoogleModalOpen(false)}>
          <div
            className="modal-box auth-google-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="google-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div className="auth-google-modal-title">
                <GoogleIcon />
                <h3 id="google-modal-title">
                  {mode === "login" ? "Masuk dengan Akun Google" : "Daftar dengan Akun Google"}
                </h3>
              </div>
              <button
                type="button"
                className="btn-close"
                aria-label="Tutup dialog Google"
                onClick={() => setIsGoogleModalOpen(false)}
              >
                ×
              </button>
            </div>

            <p className="auth-google-modal-sub">
              Masukkan akun Google milikmu untuk melanjutkan ke <strong>tocoffee</strong>:
            </p>

            <form className="auth-google-custom-form" onSubmit={handleCustomGoogleSubmit} noValidate>
              {googleError && (
                <div className="auth-alert auth-alert-error" role="alert">
                  {googleError}
                </div>
              )}
              <div className="auth-field">
                <label htmlFor="google-display-name">Nama Tampilan (Opsional)</label>
                <input
                  id="google-display-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Masukkan nama tampilan"
                  value={customGoogleName}
                  onChange={(e) => setCustomGoogleName(e.target.value)}
                />
              </div>
              <div className="auth-field">
                <label htmlFor="google-email-input">Alamat E-mail Google</label>
                <input
                  id="google-email-input"
                  type="email"
                  autoComplete="email"
                  placeholder="nama@gmail.com"
                  value={customGoogleEmail}
                  onChange={(e) => setCustomGoogleEmail(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="auth-submit-btn">
                Lanjutkan dengan Google
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
