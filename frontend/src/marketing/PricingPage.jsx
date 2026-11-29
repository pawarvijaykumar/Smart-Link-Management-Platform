import React, { useState, useEffect } from "react";
import MarketingLayout from "./MarketingLayout";
import { Check, ArrowRight, ChevronDown } from "lucide-react";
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
      "Extended analytics retention",
      "Custom link tags and bulk tagging",
      "Custom QR code styling",
      "Scheduled link activation",
    ],
  },
  {
    id: "team",
    name: "Team",
    statusBadge: "Coming later",
    description: "Collaborative workspaces and team-level administration.",
    features: [
      "Multi-user team workspace",
      "Team role permissions",
      "Shared link collections",
      "Organization-level audit logs",
    ],
  },
];

const PRICING_FAQS = [
  {
    question: "Is SmartLink really free?",
    answer:
      "Yes. SmartLink is free to use while it is in development, and there are no paid tiers or click limits right now.",
  },
  {
    question: "Will there be paid plans?",
    answer:
      "Pro and Team plans are planned, but they are not available yet. They are not for sale and nothing is charged.",
  },
  {
    question: "Where is my data stored?",
    answer:
      "Your links and click data are stored in the SmartLink database and are only visible to your account.",
  },
];

export default function PricingPage({ token, onNavigate }) {
  const [isAnimating, setIsAnimating] = useState(true);
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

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
            <span className="pricing-price-period">Free during development</span>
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

          {/* FAQ SECTION */}
          <section className="pricing-faq-section" aria-labelledby="pricing-faq-title">
            <div className="pricing-faq-header">
              <div className="pricing-faq-tag">FAQ</div>
              <h2 id="pricing-faq-title" className="pricing-faq-title">
                Frequently asked questions
              </h2>
            </div>
            <div className="pricing-faq-list" role="region" aria-label="Frequently Asked Questions">
              {PRICING_FAQS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                const triggerId = `pricing-faq-trigger-${idx}`;
                const panelId = `pricing-faq-panel-${idx}`;

                return (
                  <div key={idx} className={`pricing-faq-item ${isOpen ? "open" : ""}`}>
                    <button
                      id={triggerId}
                      type="button"
                      className="pricing-faq-trigger"
                      onClick={() => setOpenFaqIndex((prev) => (prev === idx ? -1 : idx))}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        size={18}
                        className="pricing-faq-chevron"
                        aria-hidden="true"
                        style={{
                          transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                          transition: "transform 0.2s ease",
                        }}
                      />
                    </button>

                    {isOpen && (
                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={triggerId}
                        className="pricing-faq-content"
                      >
                        <p style={{ margin: 0 }}>{item.answer}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </MarketingLayout>
  );
}
