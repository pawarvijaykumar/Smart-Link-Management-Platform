import React, { useState, useEffect } from "react";
import axios from "axios";
import MarketingLayout from "./MarketingLayout";
import BrowserMockup from "./components/BrowserMockup";
import MiniShortener from "./components/MiniShortener";
import FaqAccordion from "./components/FaqAccordion";
import authBg from "../assets/auth-bg.png";
import {
  ArrowRight,
  CheckCircle2,
  BarChart3,
  QrCode,
  Megaphone,
  Globe,
  Smartphone,
  ArrowRightLeft,
  FileText,
  ShieldCheck,
  TrendingUp,
  MousePointerClick,
  ExternalLink,
  Zap,
  GitFork,
  Activity,
} from "lucide-react";

function AnimatedNumber({ target = 0 }) {
  const isEligibleForPlus = target >= 10;
  const [displayValue, setDisplayValue] = useState(() => {
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return target;
    }
    return 0;
  });

  const [isFinished, setIsFinished] = useState(() => {
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return true;
    }
    return target <= 0;
  });

  useEffect(() => {
    if (typeof window === "undefined") {
      setDisplayValue(target);
      setIsFinished(true);
      return;
    }

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion || target <= 0) {
      setDisplayValue(target);
      setIsFinished(true);
      return;
    }

    setIsFinished(false);
    const duration = 600; // ~600ms count-up
    let startTimestamp = null;
    let animId = null;

    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const elapsed = timestamp - startTimestamp;
      const progress = Math.min(elapsed / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(easeOut * target);

      setDisplayValue(current);

      if (progress < 1) {
        animId = requestAnimationFrame(step);
      } else {
        setIsFinished(true);
      }
    };

    animId = requestAnimationFrame(step);
    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [target]);

  const showPlus = isEligibleForPlus && isFinished;

  return (
    <span style={{ display: "inline-flex", alignItems: "flex-start", justifyContent: "center" }}>
      <span>{Number(displayValue).toLocaleString()}</span>
      {showPlus && (
        <span
          style={{
            fontSize: "0.7em",
            lineHeight: 1,
            color: "inherit",
            fontWeight: "inherit",
            marginLeft: "2px",
          }}
          aria-hidden="true"
        >
          +
        </span>
      )}
    </span>
  );
}

function StatSkeleton() {
  return (
    <div
      className="mkt-stat-item"
      style={{
        minHeight: "130px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      }}
      aria-hidden="true"
    >
      <div
        style={{
          width: "90px",
          height: "40px",
          borderRadius: "8px",
          background: "rgba(122, 74, 43, 0.12)",
          marginBottom: "12px",
          animation: "mkt-stat-pulse 1.5s ease-in-out infinite",
        }}
      />
      <div
        style={{
          width: "130px",
          height: "16px",
          borderRadius: "4px",
          background: "rgba(122, 74, 43, 0.08)",
          marginBottom: "8px",
          animation: "mkt-stat-pulse 1.5s ease-in-out infinite",
        }}
      />
      <div
        style={{
          width: "180px",
          height: "12px",
          borderRadius: "4px",
          background: "rgba(122, 74, 43, 0.05)",
          animation: "mkt-stat-pulse 1.5s ease-in-out infinite",
        }}
      />
    </div>
  );
}

export default function LandingPage({ token, onNavigate }) {
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const fetchStats = async () => {
      try {
        const res = await axios
          .get("/api/public/stats")
          .catch(() => axios.get("http://localhost:5000/api/public/stats"));
        if (isMounted && res?.data) {
          setStats(res.data);
        }
      } catch (_) {
        if (isMounted) {
          setStats(null);
        }
      } finally {
        if (isMounted) {
          setLoadingStats(false);
        }
      }
    };

    fetchStats();
    return () => {
      isMounted = false;
    };
  }, []);

  const hasValidStats =
    Boolean(stats) &&
    (Number(stats.linksCreated) > 0 ||
      Number(stats.clicksTracked) > 0 ||
      Number(stats.countriesReached) > 0);

  const handleNav = (path, e) => {
    if (e) e.preventDefault();
    if (onNavigate) {
      onNavigate(path);
    } else {
      window.history.pushState({}, "", path);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }
  };

  return (
    <MarketingLayout
      title="SmartLink — Short links you can measure"
      description="Create short links and track every click by country, device and campaign."
      token={token}
      currentPath="/"
      onNavigate={onNavigate}
    >
      {/* 1. HERO SECTION (Dark neon background, overlay, headline, 2 buttons, preview, 160px fade) */}
      <section
        className="mkt-hero"
        aria-labelledby="hero-title"
        style={{ backgroundImage: `url(${authBg})` }}
      >
        <div className="mkt-container">
          <h1 id="hero-title" className="mkt-hero-title">
            Short links you can actually measure
          </h1>

          <p className="mkt-hero-subtitle">
            Create short links and track every click by country, device and campaign.
          </p>

          <div className="mkt-hero-ctas">
            <button
              type="button"
              className="mkt-btn mkt-hero-btn-primary mkt-btn-lg"
              onClick={(e) => handleNav("/login", e)}
            >
              <span>Get Started</span>
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              className="mkt-btn mkt-btn-outline-white mkt-btn-lg"
              onClick={(e) => {
                const el = document.getElementById("features");
                if (el) {
                  e.preventDefault();
                  el.scrollIntoView({ behavior: "smooth" });
                } else {
                  handleNav("/#features", e);
                }
              }}
            >
              <span>Explore features</span>
            </button>
          </div>

          {/* Quick URL Shortener Input in Hero */}
          <MiniShortener onNavigate={onNavigate} />

          {/* Real Browser Mockup with Live Dashboard Components Preview */}
          <BrowserMockup url="app.smartlink.io/dashboard" />
        </div>

        {/* Smooth 160px bottom fade into cream #faf7f2 */}
        <div className="mkt-hero-fade" aria-hidden="true" />
      </section>

      {/* REST OF THE PAGE (Cream #faf7f2 background with faint dotted grid) */}
      <div className="mkt-cream-body">
        {/* 2. STATS / HIGHLIGHTS STRIP */}
        <section className="mkt-stats-strip" aria-label="Platform metrics and highlights">
          <style>{`
            @keyframes mkt-stat-pulse {
              0%, 100% { opacity: 0.4; }
              50% { opacity: 0.85; }
            }
          `}</style>
          <div className="mkt-container">
            <div className="mkt-stats-grid">
              {loadingStats ? (
                <>
                  <StatSkeleton />
                  <StatSkeleton />
                  <StatSkeleton />
                </>
              ) : hasValidStats ? (
                <>
                  <div className="mkt-stat-item">
                    <div className="mkt-stat-number">
                      <AnimatedNumber target={stats.linksCreated} />
                    </div>
                    <div className="mkt-stat-label">Short links created</div>
                    <p style={{ margin: "8px 0 0", fontSize: "13px", color: "#6F5F4F", lineHeight: 1.45 }}>
                      Country, device, browser and referrer for every click.
                    </p>
                  </div>

                  <div className="mkt-stat-item">
                    <div className="mkt-stat-number">
                      <AnimatedNumber target={stats.clicksTracked} />
                    </div>
                    <div className="mkt-stat-label">Clicks tracked</div>
                    <p style={{ margin: "8px 0 0", fontSize: "13px", color: "#6F5F4F", lineHeight: 1.45 }}>
                      Generate a QR code for any short link and track scans.
                    </p>
                  </div>

                  <div className="mkt-stat-item">
                    <div className="mkt-stat-number">
                      <AnimatedNumber target={stats.countriesReached} />
                    </div>
                    <div className="mkt-stat-label">Countries reached</div>
                    {stats.topCountry && (
                      <div style={{ fontSize: "12px", fontWeight: "600", color: "#7A4A2B", marginTop: "4px" }}>
                        Most clicks from {stats.topCountry}
                      </div>
                    )}
                    <p style={{ margin: "8px 0 0", fontSize: "13px", color: "#6F5F4F", lineHeight: 1.45 }}>
                      Add UTM parameters and compare sources side by side.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="mkt-stat-item">
                    <h3 style={{ fontSize: "18px", fontWeight: "700", marginBottom: "8px" }}>
                      Per-click analytics
                    </h3>
                    <p className="mkt-stat-label" style={{ margin: 0, lineHeight: 1.5 }}>
                      Country, device, browser and referrer for every click.
                    </p>
                  </div>

                  <div className="mkt-stat-item">
                    <h3 style={{ fontSize: "18px", fontWeight: "700", marginBottom: "8px" }}>
                      QR codes
                    </h3>
                    <p className="mkt-stat-label" style={{ margin: 0, lineHeight: 1.5 }}>
                      Generate a QR code for any short link and track scans.
                    </p>
                  </div>

                  <div className="mkt-stat-item">
                    <h3 style={{ fontSize: "18px", fontWeight: "700", marginBottom: "8px" }}>
                      Campaign tracking
                    </h3>
                    <p className="mkt-stat-label" style={{ margin: 0, lineHeight: 1.5 }}>
                      Add UTM parameters and compare sources side by side.
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

      {/* 3. ALTERNATING FEATURE ROWS */}
      <section id="features" className="mkt-features-section" aria-labelledby="features-title">
        <div className="mkt-container">
          <div className="mkt-section-header">
            <div className="mkt-section-tag">Core Platform</div>
            <h2 id="features-title" className="mkt-section-title">
              Built to show where your clicks come from
            </h2>
            <p className="mkt-section-subtitle">
              Every short link records the country, device, browser and source of each
              click, so you can see what is working.
            </p>
          </div>

          {/* Row 1: Analytics */}
          <div className="mkt-feature-row">
            <div className="mkt-feature-text">
              <div className="mkt-card-icon">
                <BarChart3 size={20} />
              </div>
              <h3>Granular click intelligence</h3>
              <p>
                Understand who clicks your links in real time. Track device types, browser engines,
                operating system versions, and country and city level location for every click.
              </p>
              <ul className="mkt-feature-list">
                <li className="mkt-feature-list-item">
                  <CheckCircle2 size={16} className="mkt-check-icon" />
                  <span>Real-time click tracking across desktop and mobile devices</span>
                </li>
                <li className="mkt-feature-list-item">
                  <CheckCircle2 size={16} className="mkt-check-icon" />
                  <span>Comprehensive browser and operating system breakdowns</span>
                </li>
                <li className="mkt-feature-list-item">
                  <CheckCircle2 size={16} className="mkt-check-icon" />
                  <span>Daily click trend charts over 7-day, 30-day, and all-time ranges</span>
                </li>
              </ul>
            </div>

            <div className="mkt-feature-card-preview">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <div>
                  <div style={{ fontSize: "12px", color: "var(--mkt-muted)", fontWeight: "500" }}>Traffic Distribution</div>
                  <div style={{ fontSize: "20px", fontWeight: "700", color: "var(--mkt-text)", marginTop: "2px" }}>28 Clicks</div>
                </div>
                <span className="mkt-hero-badge" style={{ margin: 0 }}>
                  <TrendingUp size={12} color="#10B981" />
                  <span>+18.4% this week</span>
                </span>
              </div>

              {/* Progress visual */}
              <div style={{ marginBottom: "16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "6px" }}>
                  <span style={{ color: "var(--mkt-text)", fontWeight: "500" }}>Desktop</span>
                  <span style={{ color: "var(--mkt-muted)" }}>17 clicks (60.7%)</span>
                </div>
                <div style={{ height: "8px", borderRadius: "4px", background: "var(--mkt-surface-2)", overflow: "hidden" }}>
                  <div style={{ width: "60.7%", height: "100%", background: "var(--mkt-accent)" }}></div>
                </div>
              </div>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "6px" }}>
                  <span style={{ color: "var(--mkt-text)", fontWeight: "500" }}>Mobile</span>
                  <span style={{ color: "var(--mkt-muted)" }}>11 clicks (39.3%)</span>
                </div>
                <div style={{ height: "8px", borderRadius: "4px", background: "var(--mkt-surface-2)", overflow: "hidden" }}>
                  <div style={{ width: "39.3%", height: "100%", background: "#10B981" }}></div>
                </div>
              </div>
            </div>
          </div>

          {/* Row 2: QR Codes (Reversed) */}
          <div className="mkt-feature-row reverse">
            <div className="mkt-feature-text">
              <div className="mkt-card-icon">
                <QrCode size={20} />
              </div>
              <h3>Dynamic, trackable QR codes</h3>
              <p>
                Bridge the physical and digital world. Generate clean, high-resolution QR codes that
                route visitors through SmartLink to monitor offline scans and visitor engagement.
              </p>
              <ul className="mkt-feature-list">
                <li className="mkt-feature-list-item">
                  <CheckCircle2 size={16} className="mkt-check-icon" />
                  <span>Update destination URLs anytime without reprinting physical collateral</span>
                </li>
                <li className="mkt-feature-list-item">
                  <CheckCircle2 size={16} className="mkt-check-icon" />
                  <span>Download QR codes as PNG with error correction</span>
                </li>
                <li className="mkt-feature-list-item">
                  <CheckCircle2 size={16} className="mkt-check-icon" />
                  <span>Separate QR scan metrics from direct link clicks</span>
                </li>
              </ul>
            </div>

            <div className="mkt-feature-card-preview" style={{ textAlign: "center", padding: "32px 24px" }}>
              <div
                style={{
                  width: "120px",
                  height: "120px",
                  margin: "0 auto 16px",
                  background: "var(--mkt-surface-2)",
                  border: "1px solid var(--mkt-border)",
                  borderRadius: "12px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <QrCode size={80} color="var(--mkt-accent)" strokeWidth={1.5} />
              </div>
              <div style={{ fontSize: "14px", fontWeight: "600", color: "var(--mkt-text)", marginBottom: "4px" }}>
                smartlink.io/s/doc_guide
              </div>
              <div style={{ fontSize: "12px", color: "var(--mkt-muted)" }}>
                Dynamic QR Code &bull; 6 Scans
              </div>
            </div>
          </div>

          {/* Row 3: UTM Attribution */}
          <div className="mkt-feature-row">
            <div className="mkt-feature-text">
              <div className="mkt-card-icon">
                <Megaphone size={20} />
              </div>
              <h3>UTM source and campaign breakdown</h3>
              <p>
                Add UTM parameters manually when creating or editing your short links. SmartLink tracks
                clicks across your marketing channels so you can compare campaign performance directly on your dashboard.
              </p>
              <ul className="mkt-feature-list">
                <li className="mkt-feature-list-item">
                  <CheckCircle2 size={16} className="mkt-check-icon" />
                  <span>Add UTM source, medium, and campaign parameters manually</span>
                </li>
                <li className="mkt-feature-list-item">
                  <CheckCircle2 size={16} className="mkt-check-icon" />
                  <span>UTM source and campaign breakdown on your dashboard</span>
                </li>
                <li className="mkt-feature-list-item">
                  <CheckCircle2 size={16} className="mkt-check-icon" />
                  <span>Side-by-side click comparison by source and campaign</span>
                </li>
              </ul>
            </div>

            <div className="mkt-feature-card-preview">
              <div style={{ fontSize: "13px", fontWeight: "600", color: "var(--mkt-text)", marginBottom: "14px" }}>
                Campaign: spring_launch
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "13px" }}>
                  <span style={{ color: "var(--mkt-text)" }}>Twitter Social</span>
                  <span style={{ fontWeight: "600", color: "var(--mkt-accent)" }}>11 clicks</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "13px" }}>
                  <span style={{ color: "var(--mkt-text)" }}>Google CPC & Organic</span>
                  <span style={{ fontWeight: "600", color: "var(--mkt-accent)" }}>10 clicks</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "13px" }}>
                  <span style={{ color: "var(--mkt-text)" }}>Direct / Bookmarks</span>
                  <span style={{ fontWeight: "600", color: "var(--mkt-accent)" }}>4 clicks</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "13px" }}>
                  <span style={{ color: "var(--mkt-text)" }}>Email Newsletter</span>
                  <span style={{ fontWeight: "600", color: "var(--mkt-accent)" }}>2 clicks</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "13px" }}>
                  <span style={{ color: "var(--mkt-text)" }}>LinkedIn Post</span>
                  <span style={{ fontWeight: "600", color: "var(--mkt-accent)" }}>1 click</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. FEATURE GRID (6 CARDS) */}
      <section className="mkt-grid-section" aria-labelledby="grid-title">
        <div className="mkt-container">
          <div className="mkt-section-header">
            <div className="mkt-section-tag">Capabilities</div>
            <h2 id="grid-title" className="mkt-section-title">
              What you can do with SmartLink
            </h2>
            <p className="mkt-section-subtitle">
              Create short links, share QR codes, tag campaigns with UTM parameters and
              read the results in one dashboard.
            </p>
          </div>

          <div className="mkt-grid-6">
            {/* Card 1 */}
            <div className="mkt-grid-card">
              <div className="mkt-card-icon">
                <Globe size={18} />
              </div>
              <h4>Geo-Location Analytics</h4>
              <p>
                Inspect visitor origins down to countries and territories using lightweight IP-lookup databases.
              </p>
            </div>

            {/* Card 2 */}
            <div className="mkt-grid-card">
              <div className="mkt-card-icon">
                <Smartphone size={18} />
              </div>
              <h4>Device & OS Intelligence</h4>
              <p>
                Accurately differentiate mobile, tablet, and desktop visitors with client hint and user-agent parsing.
              </p>
            </div>

            {/* Card 3 */}
            <div className="mkt-grid-card">
              <div className="mkt-card-icon">
                <ArrowRightLeft size={18} />
              </div>
              <h4>Link Comparison</h4>
              <p>
                Benchmark two links side-by-side to compare referral performance, click volume, and device ratios.
              </p>
            </div>

            {/* Card 4 */}
            <div className="mkt-grid-card">
              <div className="mkt-card-icon">
                <FileText size={18} />
              </div>
              <h4>Automated Reports</h4>
              <p>
                Generate executive-ready PDF summaries and complete CSV datasets for client or stakeholder reporting.
              </p>
            </div>

            {/* Card 5 */}
            <div className="mkt-grid-card">
              <div className="mkt-card-icon">
                <ShieldCheck size={18} />
              </div>
              <h4>Access & Expiration Control</h4>
              <p>
                Set strict expiration dates or maximum click limits to automatically pause promotional short links.
              </p>
            </div>

            {/* Card 6 */}
            <div className="mkt-grid-card">
              <div className="mkt-card-icon">
                <GitFork size={18} />
              </div>
              <h4>A/B link testing</h4>
              <p>
                Send half of your visitors to one destination and half to another, then compare clicks side by side.
              </p>
            </div>

            {/* Card 7 */}
            <div className="mkt-grid-card">
              <div className="mkt-card-icon">
                <Activity size={18} />
              </div>
              <h4>Activity patterns</h4>
              <p>
                See your best day of the week, the hour when most clicks arrive, and a yearly calendar of click activity.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. HOW IT WORKS (3 STEPS) */}
      <section className="mkt-how-section" aria-labelledby="how-title">
        <div className="mkt-container">
          <div className="mkt-section-header">
            <div className="mkt-section-tag">Workflow</div>
            <h2 id="how-title" className="mkt-section-title">
              Get started in three simple steps
            </h2>
            <p className="mkt-section-subtitle">
              From pasting a long URL to evaluating visitor attribution in less than a minute.
            </p>
          </div>

          <div className="mkt-steps-grid">
            <div className="mkt-step-card">
              <div className="mkt-step-num">STEP 1</div>
              <h4>Create</h4>
              <p>
                Paste your destination URL, specify custom aliases, assign UTM parameters, and set optional
                expiration limits.
              </p>
            </div>

            <div className="mkt-step-card">
              <div className="mkt-step-num">STEP 2</div>
              <h4>Share</h4>
              <p>
                Distribute short URLs across ads, social posts, emails, or download QR codes as PNG.
              </p>
            </div>

            <div className="mkt-step-card">
              <div className="mkt-step-num">STEP 3</div>
              <h4>Analyse</h4>
              <p>
                Monitor clicks, review country breakdowns, evaluate campaigns, and export PDF reports directly from your dashboard.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. FAQ ACCORDION */}
      <section className="mkt-faq-section" aria-labelledby="faq-title">
        <div className="mkt-container">
          <div className="mkt-section-header">
            <div className="mkt-section-tag">FAQ</div>
            <h2 id="faq-title" className="mkt-section-title">
              Frequently asked questions
            </h2>
            <p className="mkt-section-subtitle">
              Everything you need to know about SmartLink features, link retention, and analytics.
            </p>
          </div>

          <FaqAccordion />
        </div>
      </section>

      {/* 7. FINAL CALL TO ACTION BAND */}
      <section className="mkt-cta-band" aria-labelledby="cta-title">
        <div className="mkt-container">
          <div className="mkt-cta-box">
            <h2 id="cta-title">Start measuring short links today</h2>
            <p>
              Create short links and see exactly where your clicks come from. SmartLink is free to use while in development.
            </p>
            <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
              <button
                type="button"
                className="mkt-btn mkt-btn-primary mkt-btn-lg"
                onClick={(e) => handleNav(token ? "/dashboard" : "/register", e)}
              >
                <span>{token ? "Open dashboard" : "Create free account"}</span>
                <ArrowRight size={16} />
              </button>
              <button
                type="button"
                className="mkt-btn mkt-btn-secondary mkt-btn-lg"
                onClick={(e) => handleNav("/pricing", e)}
              >
                <span>View pricing</span>
              </button>
            </div>
          </div>
        </div>
      </section>
      </div>
    </MarketingLayout>
  );
}
