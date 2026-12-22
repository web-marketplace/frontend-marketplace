import { useEffect, useState } from "react";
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

export default function AuthPage({ onAuthSuccess, initialMode = "login", themeToggle = null }) {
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

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const switchMode = (nextMode, { clearAlerts = true } = {}) => {
    setMode(nextMode);
    if (clearAlerts) {
      setErrorMsg("");
      setInfoMsg("");
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg("");
    setInfoMsg("");

    const normalizedEmail = loginEmail.trim().toLowerCase();
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setErrorMsg("Masukkan alamat e-mail yang valid.");
      return;
    }
    if (!loginPassword) {
      setErrorMsg("Password wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.loginUser({
        email: normalizedEmail,
        password: loginPassword,
      });
      const token = res?.token;
      const user = res?.user ?? res;
      if (!user?.email) {
        throw new Error("Respons login tidak valid.");
      }

      setLoginPassword("");
      onAuthSuccess({
        id: user.id,
        username: user.name || normalizedEmail.split("@")[0],
        email: user.email,
        token,
        provider: "email",
      });
    } catch (err) {
      // Fallback check localStorage if user previously registered offline
      const users = loadRegisteredUsers();
      const matchedUser = users.find((u) => u.email?.toLowerCase() === normalizedEmail);
      if (matchedUser && matchedUser.password === loginPassword) {
        setLoginPassword("");
        onAuthSuccess({
          id: matchedUser.id,
          username: matchedUser.username,
          email: matchedUser.email,
          provider: matchedUser.provider || "email",
        });
        return;
      }

      const status = err?.status;
      const message = String(err?.message || "");
      if (status === 404 || /not found|belum terdaftar/i.test(message)) {
        setRegEmail(normalizedEmail);
        setMode("register");
        setInfoMsg("Email belum terdaftar. Silakan lengkapi data di tab Register.");
        return;
      }

      setErrorMsg(message || "Email atau password salah. Jika belum punya akun, silakan daftar di tab Register.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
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
      const res = await api.registerUser({
        name: trimmedUsername,
        email: normalizedEmail,
        password: regPassword,
      });
      const token = res?.token;
      const user = res?.user ?? res;

      const existingUsers = loadRegisteredUsers();
      const withoutDup = existingUsers.filter((u) => u.email?.toLowerCase() !== normalizedEmail);
      saveRegisteredUsers([
        ...withoutDup,
        {
          id: user?.id || `local-${Date.now()}`,
          username: user?.name || trimmedUsername,
          email: normalizedEmail,
          password: regPassword,
          provider: "email",
        },
      ]);

      setRegPassword("");
      setRegConfirmPassword("");
      onAuthSuccess({
        id: user?.id || `local-${Date.now()}`,
        username: user?.name || trimmedUsername,
        email: user?.email || normalizedEmail,
        token,
        provider: "email",
      });
    } catch (err) {
      setErrorMsg(err?.message || "Gagal mendaftarkan akun.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      {themeToggle && <div className="auth-theme-float">{themeToggle}</div>}
      <div className="auth-layout">
        <section className="auth-hero-panel" aria-label="Tentang toco market">
          <div className="auth-brand-row">
            <span className="toco-brand-badge">toco</span>
            <span className="brand-title">toco market</span>
          </div>
          <span className="auth-eyebrow">MARKETPLACE &amp; SELLER HUB • 0% ADMIN</span>
          <h1 className="auth-hero-title">Satu akun untuk belanja berbagai kebutuhan, tonton live &amp; short video, hingga kelola toko.</h1>
          <p className="auth-hero-desc">Jual dan temukan beragam produk di marketplace, nikmati Flash Sale, konsultasi AI Seller, dan pengalaman belanja cepat.</p>

          <ul className="auth-feature-list">
            <li>
              <span className="auth-feature-dot" aria-hidden="true" />
              <span>Akses beragam kategori produk &amp; Flash Sale</span>
            </li>
            <li>
              <span className="auth-feature-dot" aria-hidden="true" />
              <span>Tonton Short &amp; Live dengan Keranjang Kuning instan</span>
            </li>
            <li>
              <span className="auth-feature-dot" aria-hidden="true" />
              <span>Masuk aman dan cepat dengan Email &amp; Password</span>
            </li>
          </ul>
        </section>

        <main className="auth-card">
          <div className="auth-mode-tabs" role="tablist" aria-label="Pilih mode autentikasi">
            <button type="button" role="tab" aria-selected={mode === "login"} className={`auth-mode-tab ${mode === "login" ? "active" : ""}`} disabled={submitting} onClick={() => switchMode("login")}>
              Masuk (Login)
            </button>
            <button type="button" role="tab" aria-selected={mode === "register"} className={`auth-mode-tab ${mode === "register" ? "active" : ""}`} disabled={submitting} onClick={() => switchMode("register")}>
              Daftar (Register)
            </button>
          </div>

          <div className="auth-card-head">
            <h2>{mode === "login" ? "Selamat Datang Kembali" : "Buat Akun toco market"}</h2>
            <p>{mode === "login" ? "Masukkan email dan password akunmu untuk masuk ke toco market." : "Lengkapi data di bawah ini untuk mulai belanja dan berjualan di marketplace."}</p>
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
                <input id="login-email" type="email" autoComplete="email" placeholder="nama@email.com" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} disabled={submitting} required />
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
                    disabled={submitting}
                    required
                  />
                  <button type="button" className="auth-toggle-pw" aria-pressed={showLoginPassword} disabled={submitting} onClick={() => setShowLoginPassword((prev) => !prev)}>
                    {showLoginPassword ? "Sembunyikan" : "Lihat"}
                  </button>
                </div>
              </div>

              <button type="submit" className="auth-submit-btn" disabled={submitting}>
                {submitting ? "Memproses..." : "Masuk"}
              </button>

              <p className="auth-switch-text">
                Belum pernah login atau belum punya akun?{" "}
                <button type="button" className="auth-link-btn" disabled={submitting} onClick={() => switchMode("register")}>
                  Daftar di sini
                </button>
              </p>
            </form>
          ) : (
            <form className="auth-form" onSubmit={handleRegisterSubmit} noValidate>
              <div className="auth-field">
                <label htmlFor="reg-username">Username</label>
                <input id="reg-username" type="text" autoComplete="username" placeholder="Contoh: seller_anda" value={regUsername} onChange={(e) => setRegUsername(e.target.value)} disabled={submitting} required />
              </div>

              <div className="auth-field">
                <label htmlFor="reg-email">Alamat E-mail</label>
                <input id="reg-email" type="email" autoComplete="email" placeholder="nama@email.com" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} disabled={submitting} required />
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
                    disabled={submitting}
                    required
                  />
                  <button type="button" className="auth-toggle-pw" aria-pressed={showRegPassword} disabled={submitting} onClick={() => setShowRegPassword((prev) => !prev)}>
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
                    disabled={submitting}
                    required
                  />
                  <button type="button" className="auth-toggle-pw" aria-pressed={showRegConfirmPassword} disabled={submitting} onClick={() => setShowRegConfirmPassword((prev) => !prev)}>
                    {showRegConfirmPassword ? "Sembunyikan" : "Lihat"}
                  </button>
                </div>
              </div>

              <button type="submit" className="auth-submit-btn" disabled={submitting}>
                {submitting ? "Mendaftarkan..." : "Register"}
              </button>

              <p className="auth-switch-text">
                Sudah punya akun?{" "}
                <button type="button" className="auth-link-btn" disabled={submitting} onClick={() => switchMode("login")}>
                  Masuk sekarang
                </button>
              </p>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
