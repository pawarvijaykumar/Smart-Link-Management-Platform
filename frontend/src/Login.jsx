// CHANGE: Clerk SignIn component — 2026-12-05
import { useState, useEffect } from "react";
import { Link2, Activity, Globe, QrCode, Lock } from "lucide-react";
import { SignIn, SignUp } from "@clerk/react";
import { useTheme } from "./context/ThemeContext";
import PageBackground from "./components/PageBackground";
import DigitalWaveBackground from "./components/DigitalWaveBackground";
import authBg from "./assets/auth-bg.png";

const AUTH_URL = "http://localhost:5000/api/v1/users";

function Login({ onLoginSuccess, initialError = "", initialMode = "login", onNavigate }) {
  const { effectiveTheme } = useTheme();

  const [mode, setMode] = useState(() => {
    try {
      if (typeof window !== "undefined") {
        if (window.location.pathname === "/register") return "register";
        if (window.location.pathname === "/login") return "login";
      }
    } catch (_) {}
    return initialMode;
  });

  const [error, setError] = useState(initialError);
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!loading) return undefined;

    const timeoutId = window.setTimeout(() => {
      setLoading(false);
    }, 10000);

    return () => window.clearTimeout(timeoutId);
  }, [loading]);

  // Check URL query parameters or pathname for resetToken, token, or prefill url on mount
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const pathMatch =
        typeof window !== "undefined"
          ? window.location.pathname.match(/\/reset-password\/([^/?#]+)/)
          : null;
      const tokenParam =
        params.get("resetToken") || params.get("token") || (pathMatch ? pathMatch[1] : null);
      if (tokenParam) {
        setMode("reset");
        setError("");
        setSuccessMsg("");
      }
      const prefillUrl = params.get("url");
      if (prefillUrl) {
        try {
          sessionStorage.setItem("smartlink_prefill_url", prefillUrl);
        } catch (_) {}
      }
    } catch {
      // Ignore URL parsing errors
    }
  }, []);

  // Sync panel mode with browser back/forward navigation
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      if (path === "/register") setMode("register");
      else if (path === "/login") setMode("login");
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const appearance = {
    theme: "light",
    options: {
      elevation: "flush",
      socialButtonsPlacement: "top",
      socialButtonsVariant: "blockButton",
    },
    variables: {
      colorPrimary: "#7A4A2B",
      colorPrimaryForeground: "#FFFFFF",
      colorForeground: "#2B1D14",
      colorBackground: "transparent",
      colorInput: "#FFFFFF",
      colorInputForeground: "#2B1D14",
      colorBorder: "#A08D78",
      colorPlaceholder: "#8A7A6B",
      colorRing: "#7A4A2B",
      borderRadius: "8px",
      fontFamily: "'Geist', sans-serif",
      fontSize: "14px",
      fontWeight: {
        normal: 500,
        medium: 600,
        semibold: 600,
        bold: 600,
      },
      errorColor: "#B3402F",
      successColor: "#4F7A4A",
    },
    elements: {
      header: {
        display: "none",
      },
      footerAction: {
        display: "none",
      },
      rootBox: {
        width: "100%",
        backgroundColor: "transparent",
        border: "none",
        boxShadow: "none",
        borderRadius: 0,
        padding: 0,
      },
      cardBox: {
        width: "100%",
        maxWidth: "400px",
        backgroundColor: "transparent",
        border: "none",
        boxShadow: "none",
        borderRadius: 0,
        padding: 0,
      },
      card: {
        width: "100%",
        backgroundColor: "transparent",
        border: "none",
        boxShadow: "none",
        borderRadius: 0,
        padding: 0,
      },
      footer: {
        backgroundColor: "transparent",
        border: "none",
        boxShadow: "none",
        borderRadius: 0,
        padding: "16px 0",
        marginTop: "16px",
        textAlign: "center",
        fontSize: 12,
        color: "#6B5B4B",
      },
      formButtonPrimary: {
        height: "40px",
        fontSize: "14px",
        fontWeight: 600,
        backgroundColor: "#7A4A2B",
        backgroundImage: "none",
        borderRadius: "8px",
        boxShadow: "none",
      },
      input: {
        height: "40px",
        backgroundColor: "#FFFFFF",
        border: "1px solid #A08D78",
        borderRadius: "8px",
      },
      formFieldInput: {
        "& label": {
          fontSize: 13,
          fontWeight: 500,
        },
      },
      socialButtonsRoot: {
        gap: 8,
      },
      socialButtons: {
        gap: 8,
      },
      socialButtonsBlockButton: {
        height: "40px",
        width: "100%",
        border: "1px solid #A08D78",
        borderRadius: "8px",
        boxShadow: "none",
        backgroundColor: "#FFFFFF",
      },
      socialButtonsBlockButtonText: {
        fontSize: 14,
        fontWeight: 500,
      },
    },
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    setError("");
    setSuccessMsg("");
    const path = newMode === "register" ? "/register" : "/login";
    if (typeof window !== "undefined" && window.location.pathname !== path) {
      if (onNavigate) {
        onNavigate(path);
      } else {
        window.history.pushState({}, "", path);
      }
    }
  };

  return (
    <div className="page auth-wrapper">
      <DigitalWaveBackground />
      <main
        className={`auth-card auth-sliding-card ${mode === "register" ? "register" : ""}`}
        id="authCard"
      >
        {/* Sliding Image Panel Background */}
        <div
          className="auth-slide-bg"
          style={{ backgroundImage: `url(${authBg})` }}
          aria-hidden="true"
        />

        {/* HERO: Register view (shown on left when mode is register) */}
        <section className="auth-hero register" aria-label="Existing account">
          {/* Middle: heading, one-line subtext, switch button, and floating stat card */}
          <div className="auth-hero-center">
            <div className="auth-hero-middle">
              <h2 className="auth-hero-title">Welcome back</h2>
              <p className="auth-hero-subtext">Login to review your account and continue your journey.</p>
              <button
                type="button"
                className="auth-hero-switch"
                onClick={() => switchMode("login")}
              >
                Login
              </button>
            </div>

            {/* Small glass-style floating card */}
            <div className="auth-hero-glass-card">
              <div className="auth-hero-stat-meta">
                <span className="auth-hero-stat-label" style={{ fontSize: "12px", fontWeight: "600", color: "#ffffff", marginBottom: "3px" }}>
                  Per-click analytics
                </span>
                <span style={{ fontSize: "11px", color: "rgba(255, 255, 255, 0.72)", lineHeight: "1.4" }}>
                  See country, device and campaign for every link.
                </span>
              </div>
            </div>
          </div>

          {/* Bottom: 3 short feature points with small icons & developer profile links */}
          <div className="auth-hero-bottom">
            <div className="auth-hero-features">
              <div className="auth-hero-feature-item">
                <div className="auth-hero-feature-icon" aria-hidden="true">
                  <Activity size={13} strokeWidth={2.4} />
                </div>
                <span>Track every click</span>
              </div>
              <div className="auth-hero-feature-item">
                <div className="auth-hero-feature-icon" aria-hidden="true">
                  <Globe size={13} strokeWidth={2.4} />
                </div>
                <span>Country and device insights</span>
              </div>
              <div className="auth-hero-feature-item">
                <div className="auth-hero-feature-icon" aria-hidden="true">
                  <QrCode size={13} strokeWidth={2.4} />
                </div>
                <span>Branded QR codes</span>
              </div>
            </div>

            {/* Welcome Panel Profile Social Links */}
            <div className="auth-hero-social" aria-label="Developer profiles">
              <span className="auth-hero-social-heading">Connect with Developer</span>
              <div className="auth-hero-social-links">
                <a
                  href="https://github.com/pawarvijaykumar"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="auth-hero-social-link auth-hero-social-link--github"
                  aria-label="Visit Vijay Kumar's GitHub Profile (opens in new tab)"
                >
                  <svg
                    className="auth-hero-social-svg"
                    viewBox="0 0 24 24"
                    width="15"
                    height="15"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
                    />
                  </svg>
                  <span className="auth-hero-social-name">GitHub</span>
                  <span className="auth-hero-tooltip" role="tooltip">
                    GitHub Profile
                  </span>
                </a>

                <a
                  href="https://www.linkedin.com/in/vijaykumar-pawar-943a64409/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="auth-hero-social-link auth-hero-social-link--linkedin"
                  aria-label="Visit Vijay Kumar's LinkedIn Profile (opens in new tab)"
                >
                  <svg
                    className="auth-hero-social-svg"
                    viewBox="0 0 24 24"
                    width="15"
                    height="15"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
                  </svg>
                  <span className="auth-hero-social-name">LinkedIn</span>
                  <span className="auth-hero-tooltip" role="tooltip">
                    LinkedIn Profile
                  </span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* HERO: Login view (shown on right when mode is login/forgot/reset) */}
        <section className="auth-hero login" aria-label="New account">
          {/* Middle: heading, one-line subtext, switch button, and floating stat card */}
          <div className="auth-hero-center">
            <div className="auth-hero-middle">
              {mode === "forgot" || mode === "reset" ? (
                <>
                  <h2 className="auth-hero-title">Remember it?</h2>
                  <p className="auth-hero-subtext">If you remember your password, you can sign in directly.</p>
                  <button
                    type="button"
                    className="auth-hero-switch"
                    onClick={() => switchMode("login")}
                  >
                    Sign In
                  </button>
                </>
              ) : (
                <>
                  <h2 className="auth-hero-title">Hello there</h2>
                  <p className="auth-hero-subtext">Begin your journey with us and discover something new.</p>
                  <button
                    type="button"
                    className="auth-hero-switch"
                    onClick={() => switchMode("register")}
                  >
                    Sign Up
                  </button>
                </>
              )}
            </div>

            {/* Small glass-style floating card */}
            <div className="auth-hero-glass-card">
              <div className="auth-hero-stat-meta">
                <span className="auth-hero-stat-label" style={{ fontSize: "12px", fontWeight: "600", color: "#ffffff", marginBottom: "3px" }}>
                  Per-click analytics
                </span>
                <span style={{ fontSize: "11px", color: "rgba(255, 255, 255, 0.72)", lineHeight: "1.4" }}>
                  See country, device and campaign for every link.
                </span>
              </div>
            </div>
          </div>

          {/* Bottom: 3 short feature points with small icons & developer profile links */}
          <div className="auth-hero-bottom">
            <div className="auth-hero-features">
              <div className="auth-hero-feature-item">
                <div className="auth-hero-feature-icon" aria-hidden="true">
                  <Activity size={13} strokeWidth={2.4} />
                </div>
                <span>Track every click</span>
              </div>
              <div className="auth-hero-feature-item">
                <div className="auth-hero-feature-icon" aria-hidden="true">
                  <Globe size={13} strokeWidth={2.4} />
                </div>
                <span>Country and device insights</span>
              </div>
              <div className="auth-hero-feature-item">
                <div className="auth-hero-feature-icon" aria-hidden="true">
                  <QrCode size={13} strokeWidth={2.4} />
                </div>
                <span>Branded QR codes</span>
              </div>
            </div>

            {/* Welcome Panel Profile Social Links */}
            <div className="auth-hero-social" aria-label="Developer profiles">
              <span className="auth-hero-social-heading">Connect with Developer</span>
              <div className="auth-hero-social-links">
                <a
                  href="https://github.com/pawarvijaykumar"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="auth-hero-social-link auth-hero-social-link--github"
                  aria-label="Visit Vijay Kumar's GitHub Profile (opens in new tab)"
                >
                  <svg
                    className="auth-hero-social-svg"
                    viewBox="0 0 24 24"
                    width="15"
                    height="15"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
                    />
                  </svg>
                  <span className="auth-hero-social-name">GitHub</span>
                  <span className="auth-hero-tooltip" role="tooltip">
                    GitHub Profile
                  </span>
                </a>

                <a
                  href="https://www.linkedin.com/in/vijaykumar-pawar-943a64409/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="auth-hero-social-link auth-hero-social-link--linkedin"
                  aria-label="Visit Vijay Kumar's LinkedIn Profile (opens in new tab)"
                >
                  <svg
                    className="auth-hero-social-svg"
                    viewBox="0 0 24 24"
                    width="15"
                    height="15"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
                  </svg>
                  <span className="auth-hero-social-name">LinkedIn</span>
                  <span className="auth-hero-tooltip" role="tooltip">
                    LinkedIn Profile
                  </span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* SignIn panel - Clerk's SignIn component replaces the manual form */}
        <section
          className="auth-panel login"
          aria-label="Sign in"
        >
          <div className="auth-panel-inner">
            {/* Back to home */}
            <div className="auth-back-link-wrapper">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  if (onNavigate) {
                    onNavigate("/");
                  } else {
                    window.history.pushState({}, "", "/");
                    window.dispatchEvent(new PopStateEvent("popstate"));
                  }
                }}
                className="auth-back-link"
              >
                &larr; Back to home
              </a>
            </div>
            {/* Brand Header */}
            <div className="auth-brand">
              <div className="auth-logo-icon" aria-hidden="true">
                <Link2 size={22} strokeWidth={2.2} />
              </div>
              <div className="auth-brand-info">
                <h1 className="auth-brand-name">SmartLink</h1>
                <span className="auth-brand-tagline">Link Management & Analytics</span>
              </div>
            </div>

            {/* View Title */}
            <div className="auth-title-section">
              <h2>Welcome back</h2>
              <p>Sign in to see how your links are performing.</p>
            </div>

            {/* Helper text under the subtitle, above the form */}
            <div className="auth-form-helper">
              <Lock size={14} strokeWidth={2} className="auth-helper-icon" aria-hidden="true" />
              <span>We email you a 6-digit code. No password to remember, nothing to leak.</span>
            </div>
            <p className="auth-form-hint">Use the same email as before to see your existing links.</p>

            {/* SignIn component from Clerk */}
            <SignIn
              routing="virtual"
              appearance={appearance}
              redirectUrl="/dashboard"
              withSignUp
            />
          </div>
        </section>

        {/* SignUp panel - Clerk's SignUp component */}
        {mode === "register" && (
          <section
            className="auth-panel register"
            aria-label="Sign up"
          >
            <div className="auth-panel-inner">
              {/* Back to home */}
              <div className="auth-back-link-wrapper">
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    if (onNavigate) {
                      onNavigate("/");
                    } else {
                      window.history.pushState({}, "", "/");
                      window.dispatchEvent(new PopStateEvent("popstate"));
                    }
                  }}
                  className="auth-back-link"
                >
                  &larr; Back to home
                </a>
              </div>
              {/* Brand Header */}
              <div className="auth-brand">
                <div className="auth-logo-icon" aria-hidden="true">
                  <Link2 size={22} strokeWidth={2.2} />
                </div>
                <div className="auth-brand-info">
                  <h1 className="auth-brand-name">SmartLink</h1>
                  <span className="auth-brand-tagline">Link Management & Analytics</span>
                </div>
              </div>

              {/* View Title */}
              <div className="auth-title-section">
                <h2>Create your account</h2>
                <p>Free to start. Create short links and see every click.</p>
              </div>

              {/* Helper text under the subtitle, above the form */}
              <div className="auth-form-helper">
                <Lock size={14} strokeWidth={2} className="auth-helper-icon" aria-hidden="true" />
                <span>We send a 6-digit code to verify your email. That keeps your links yours.</span>
              </div>
              <p className="auth-form-hint">Didn't get the code? Check your spam folder.</p>

              {/* SignUp component from Clerk */}
              <SignUp
                routing="virtual"
                appearance={appearance}
                redirectUrl="/dashboard"
              />
            </div>
          </section>
        )}

        {/* Mobile-only toggle prompt */}
        <div className="auth-footer-prompt mobile-only">
          {mode === "login" && (
            <p>
              Don&apos;t have an account?{" "}
              <button
                type="button"
                className="auth-inline-link"
                onClick={() => switchMode("register")}
              >
                Create one now
              </button>
            </p>
          )}
          {(mode === "forgot" || mode === "reset") && (
            <p>
              Remember your password?{" "}
              <button
                type="button"
                className="auth-inline-link"
                onClick={() => switchMode("login")}
              >
                Sign in here
              </button>
            </p>
          )}
        </div>
      </main>
    </div>
  );
}

export default Login;