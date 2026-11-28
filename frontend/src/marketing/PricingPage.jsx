import React, { useState, useEffect } from "react";
import MarketingLayout from "./MarketingLayout";
import { Check, ArrowRight } from "lucide-react";
import "./Pricing.css";

const PLANS = [
  {
    id: "free",
    name: "Free",
    statusBadge: "Available now",
    description: "Core link shortening and click analytics for individuals and creators.",
    price: "$0",
    features: [
      "Short links with custom aliases",
      "Click analytics (country, device, browser, referrer)",
      "QR codes (PNG download)",
      "UTM campaign breakdown",
      "PDF and CSV export reports",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    statusBadge: "Coming later",
    description: "Extended analytics retention and power marketing features.",
    features: [
      "Planned: Extended analytics retention",
      "Planned: Custom link tags and bulk tagging",
      "Planned: Custom QR code styling",
      "Planned: Scheduled link activation",
    ],
  },
  {
    id: "team",
    name: "Team",
    statusBadge: "Coming later",
    description: "Collaborative workspaces and team-level administration.",
    features: [
      "Planned: Multi-user team workspace",
      "Planned: Team role permissions",
      "Planned: Shared link collections",
      "Planned: Organization-level audit logs",
    ],
  },
];

export default function PricingPage({ token, onNavigate }) {
  const [isAnimating, setIsAnimating] = useState(true);

  // Remove will-change after entrance animation completes
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsAnimating(false);
    }, 1600);
    return () => clearTimeout(timer);
  }, []);

  const handleNav = (path, e) => {
    if (e) e.preventDefault();
    if (onNavigate) {
      onNavigate(path);
    } else {
      window.history.pushState({}, "", path);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }
  };

  // Render individual card inner markup
  const renderCardInner = (plan) => {
    const isFree = plan.id === "free";
    const ctaText = isFree ? (token ? "Open dashboard" : "Get started free") : "Not available yet";
    const ctaHref = isFree ? (token ? "/dashboard" : "/register") : null;

    return (
      <>
        {plan.id === "free" && (
          <svg
            viewBox="0 0 160 160"
            className="pricing-card-illustration pricing-card-illustration--free"
            aria-hidden="true"
          >
            <rect x="14" y="52" width="76" height="40" rx="20" />
            <rect x="70" y="68" width="76" height="40" rx="20" />
          </svg>
        )}
        {plan.id === "pro" && (
          <svg
            viewBox="0 0 160 160"
            className="pricing-card-illustration pricing-card-illustration--pro"
            aria-hidden="true"
          >
            <path d="M80 8L90 70L152 80L90 90L80 152L70 90L8 80L70 70Z" />
            <path
              d="M80 30L88 72L130 80L88 88L80 130L72 88L30 80L72 72Z"
              transform="rotate(45 80 80)"
            />
          </svg>
        )}
        {plan.id === "team" && (
          <svg
            viewBox="0 0 160 160"
            className="pricing-card-illustration pricing-card-illustration--team"
            aria-hidden="true"
          >
            <circle cx="80" cy="80" r="64" />
            <ellipse cx="80" cy="80" rx="28" ry="64" />
            <path d="M16 80H144M24 48H136M24 112H136" />
          </svg>
        )}

        <div className="pricing-card-content">
        <div className="pricing-badge-row">
          <span className={`pricing-badge pricing-badge--${isFree ? "available" : "coming-soon"}`}>
            {plan.statusBadge}
          </span>
        </div>

        <h2 className="pricing-plan-name">{plan.name}</h2>
        <p className="pricing-plan-desc">{plan.description}</p>

        {isFree ? (
          <div className="pricing-price-row">
            <span className="pricing-price-full">$0</span>
            <span className="pricing-price-period">/forever</span>
          </div>
        ) : (
          <div className="pricing-price-row pricing-price-row--planned">
            <span className="pricing-price-planned">In development</span>
          </div>
        )}

        <p className="pricing-features-label">
          {isFree ? "What's included:" : "Planned features:"}
        </p>

        <ul className="pricing-features-list">
          {plan.features.map((feature, fIdx) => (
            <li key={fIdx} className="pricing-feature-item">
              <Check size={15} strokeWidth={2.2} aria-hidden="true" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>

        {isFree ? (
          <a
            href={ctaHref}
            className="pricing-cta-btn pricing-cta-btn--solid"
            onClick={(e) => handleNav(ctaHref, e)}
          >
            <span>{ctaText}</span>
            <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
          </a>
        ) : (
          <button
            type="button"
            className="pricing-cta-btn pricing-cta-btn--disabled"
            disabled
          >
            <span>Not available yet</span>
          </button>
        )}
      </div>
    </>
  );
  };

  return (
    <MarketingLayout
      title="Pricing — SmartLink is free in development"
      description="SmartLink is free to use while in development. No payment required."
      token={token}
      currentPath="/pricing"
      onNavigate={onNavigate}
      backgroundVariant="none"
    >
      <div className={`pricing-page ${isAnimating ? "pricing-animating" : ""}`}>
        {/* 1. PRICING BACKGROUND LAYER (Faint dotted grid & soft brown glow) */}
        <div className="pricing-bg-layer" aria-hidden="true">
          <div className="pricing-bg-glow" />
          <div className="pricing-pattern-layer">
            <div className="pricing-pattern-tiles" />
          </div>
        </div>

        <div className="pricing-content-wrap">
          {/* HEADER */}
          <header className="pricing-header">
            <h1 className="pricing-title">Choose your plan</h1>
            <p className="pricing-subtitle">
              SmartLink is free while it is in development.
            </p>
          </header>

          {/* THREE PRICING CARDS */}
          <div className="pricing-cards-grid">
            {/* Free Card (Left) */}
            <article className="pricing-card pricing-card--free">
              {renderCardInner(PLANS[0])}
            </article>

            {/* Pro Card (Middle) */}
            <article className="pricing-card pricing-card--pro">
              {renderCardInner(PLANS[1])}
            </article>

            {/* Team Card (Right) */}
            <article className="pricing-card pricing-card--team">
              {renderCardInner(PLANS[2])}
            </article>
          </div>
        </div>
      </div>
    </MarketingLayout>
  );
}
