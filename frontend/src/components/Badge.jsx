import React from "react";
import "./Badge.css";

function normalizeStatus(status) {
  const s = String(status || "new").toLowerCase().trim();
  if (s === "new") return { label: "New", variant: "new" };
  if (s === "reviewing" || s === "in_review" || s === "in review") return { label: "In review", variant: "in-review" };
  if (s === "done" || s === "resolved") return { label: "Resolved", variant: "resolved" };
  if (s === "declined") return { label: "Declined", variant: "declined" };
  if (s === "planned") return { label: "Planned", variant: "planned" };
  return { label: status, variant: "neutral" };
}

export default function Badge({
  status = "new",
  label,
  className = "",
  ...props
}) {
  const norm = normalizeStatus(status);
  const displayLabel = label || norm.label;

  return (
    <span
      className={`status-badge status-badge--${norm.variant} ${className}`.trim()}
      {...props}
    >
      {displayLabel}
    </span>
  );
}

export { Badge };
