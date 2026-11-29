import React, { forwardRef } from "react";
import "./Button.css";

const Button = forwardRef(function Button(
  {
    children,
    variant = "secondary", // "primary" | "secondary" | "ghost" | "danger"
    size = "md", // "sm" | "md" | "lg"
    icon: Icon,
    iconRight: IconRight,
    iconOnly = false,
    loading = false,
    disabled = false,
    className = "",
    type = "button",
    title,
    "aria-label": ariaLabel,
    onClick,
    ...props
  },
  ref
) {
  const isIconOnly = iconOnly || (!children && Boolean(Icon));
  const effectiveDisabled = disabled || loading;

  const classes = [
    "btn-base",
    `btn--${variant}`,
    `btn--${size}`,
    isIconOnly ? "btn--icon-only" : "",
    loading ? "btn--loading" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const resolvedAriaLabel = ariaLabel || (isIconOnly && title ? title : undefined);

  return (
    <button
      ref={ref}
      type={type}
      disabled={effectiveDisabled}
      className={classes}
      aria-label={resolvedAriaLabel}
      aria-disabled={effectiveDisabled}
      aria-busy={loading ? "true" : undefined}
      title={title || (isIconOnly ? resolvedAriaLabel : undefined)}
      onClick={effectiveDisabled ? undefined : onClick}
      {...props}
    >
      {loading ? (
        <span className="btn-spinner" aria-hidden="true" />
      ) : Icon ? (
        <Icon className="btn-icon" size={size === "sm" ? 14 : size === "lg" ? 18 : 16} strokeWidth={1.75} aria-hidden="true" />
      ) : null}

      {!isIconOnly && children && <span className="btn-content">{children}</span>}

      {!isIconOnly && !loading && IconRight ? (
        <IconRight className="btn-icon-right" size={size === "sm" ? 14 : size === "lg" ? 18 : 16} strokeWidth={1.75} aria-hidden="true" />
      ) : null}
    </button>
  );
});

export default Button;
export { Button };
