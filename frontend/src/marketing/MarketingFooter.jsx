import React from "react";
import { Link2 } from "lucide-react";

export default function MarketingFooter({ onNavigate }) {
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
    <footer className="mkt-footer" role="contentinfo">
      <div className="mkt-container">
        <div className="mkt-footer-grid" style={{ gridTemplateColumns: "2fr 1fr 1fr" }}>
          {/* Brand Column */}
          <div className="mkt-footer-brand">
            <a
              href="/"
              className="mkt-logo-link"
              onClick={(e) => handleNav("/", e)}
              aria-label="SmartLink Home"
            >
              <div className="mkt-logo-icon">
                <Link2 size={18} strokeWidth={2} />
              </div>
              <span>SmartLink</span>
            </a>
            <p>
              Short links, real-time campaign attribution, and click intelligence.
            </p>
          </div>

          {/* Column 1: Product */}
          <div className="mkt-footer-col">
            <h5>Product</h5>
            <ul>
              <li>
                <a href="/#features" onClick={(e) => handleNav("/#features", e)}>
                  Features
                </a>
              </li>
              <li>
                <a href="/pricing" onClick={(e) => handleNav("/pricing", e)}>
                  Pricing
                </a>
              </li>
              <li>
                <a href="/changelog" onClick={(e) => handleNav("/changelog", e)}>
                  Changelog
                </a>
              </li>
            </ul>
          </div>

          {/* Column 2: Resources */}
          <div className="mkt-footer-col">
            <h5>Resources</h5>
            <ul>
              <li>
                <a href="/docs" onClick={(e) => handleNav("/docs", e)}>
                  Docs
                </a>
              </li>
              <li>
                <a href="/docs" onClick={(e) => handleNav("/docs", e)}>
                  API Reference
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mkt-footer-bottom">
          <span>&copy; {new Date().getFullYear()} SmartLink</span>
          <span>Short links with click analytics.</span>
        </div>
      </div>
    </footer>
  );
}
