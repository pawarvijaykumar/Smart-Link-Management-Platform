import React, { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQ_ITEMS = [
  {
    q: "Can I use custom domains for my short links?",
    a: "Custom domains are planned but not available yet. Short links currently use the default SmartLink domain."
  },
  {
    q: "How does UTM parameter tracking work?",
    a: "You can add standard UTM parameters (source, medium, campaign, term, content) manually when creating or editing a link. SmartLink provides a UTM source and campaign breakdown on your dashboard."
  },
  {
    q: "Is there a limit to how many clicks are tracked?",
    a: "SmartLink is free to use while in development. There are no paid tiers or click limits enforced on active links."
  },
  {
    q: "Can I change a destination URL after creating a link?",
    a: "Yes. You can edit destination URLs, modify access rules, or pause link routing at any time without invalidating printed QR codes or previously shared short links."
  },
  {
    q: "How are QR codes generated and tracked?",
    a: "Dynamic QR codes are generated instantly for any short link and can be downloaded as PNG. Scans pass through SmartLink to capture device types, operating systems, browsers, and location."
  },
  {
    q: "What analytics are included?",
    a: "SmartLink is free to use while in development and includes real-time click counts, device categorization (mobile vs desktop), browser identification, country and city locations, UTM breakdowns, and daily trend charts."
  }
];

export default function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState(0);

  const toggle = (idx) => {
    setOpenIndex((prev) => (prev === idx ? -1 : idx));
  };

  return (
    <div className="mkt-faq-list" role="region" aria-label="Frequently Asked Questions">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIndex === idx;
        const triggerId = `faq-trigger-${idx}`;
        const panelId = `faq-panel-${idx}`;

        return (
          <div key={idx} className={`mkt-faq-item ${isOpen ? "open" : ""}`}>
            <button
              id={triggerId}
              type="button"
              className="mkt-faq-trigger"
              onClick={() => toggle(idx)}
              aria-expanded={isOpen}
              aria-controls={panelId}
            >
              <span>{item.q}</span>
              <ChevronDown
                size={18}
                style={{
                  transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                  transition: "transform 0.2s ease",
                  color: "var(--mkt-muted)"
                }}
              />
            </button>

            {isOpen && (
              <div
                id={panelId}
                role="region"
                aria-labelledby={triggerId}
                className="mkt-faq-content"
              >
                <p style={{ margin: 0 }}>{item.a}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
