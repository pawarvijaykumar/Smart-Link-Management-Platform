import { useEffect, useRef } from "react";
import { useGoogleOAuth } from "@react-oauth/google";

/**
 * GoogleLoginOnce
 * -----------------
 * Renders a Google "Sign in with Google" button but guarantees that
 * google.accounts.id.initialize() is called ONLY once (useRef guard).
 *
 * The @react-oauth/google <GoogleLogin> component calls initialize() in a
 * useEffect. With React StrictMode that effect can run twice on mount, and the
 * Login page renders the button in two places, producing the console warning
 * "google.accounts.id.initialize() is called multiple times".
 *
 * This component initializes Google Identity Services exactly once and then
 * renders the button via renderButton(), so initialize() is never repeated.
 */
export default function GoogleLoginOnce({
  onSuccess,
  onError,
  text = "continue_with",
  shape = "rectangular",
  size = "large",
}) {
  const { clientId, scriptLoadedSuccessfully } = useGoogleOAuth();
  const initRef = useRef(false);
  const btnRef = useRef(null);

  useEffect(() => {
    if (!scriptLoadedSuccessfully || initRef.current) return;
    const id = window.google?.accounts?.id;
    if (!id) return;

    initRef.current = true;

    id.initialize({
      client_id: clientId,
      callback: (credentialResponse) => {
        if (!credentialResponse?.credential) {
          onError?.();
          return;
        }
        const { credential, select_by } = credentialResponse;
        onSuccess?.({
          credential,
          clientId,
          select_by,
        });
      },
      // Keep the button options consistent with the previous <GoogleLogin> usage.
      ...(size === "large" ? {} : {}),
    });

    if (btnRef.current) {
      id.renderButton(btnRef.current, {
        type: "standard",
        theme: "outline",
        size,
        text,
        shape,
        width: "100%",
      });
    }
  }, [clientId, scriptLoadedSuccessfully, onSuccess, onError, size, text, shape]);

  return (
    <div
      ref={btnRef}
      className="auth-google-button"
      style={{ height: size === "large" ? 40 : 32, width: "100%" }}
    />
  );
}
