import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import axios from "axios";

export const PUBLIC_MODE_KEY = "smartlink_public_mode";
export const getUserAppearanceKey = (userId) => (userId ? `smartlink_appearance_${userId}` : null);

// API base URL — single source of truth, matches the rest of the app (never the Vite port)
const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000";

// Cleanup legacy global storage keys
try {
  if (typeof localStorage !== "undefined") {
    localStorage.removeItem("smartlink.appearance");
    localStorage.removeItem("smartlink-appearance");
    localStorage.removeItem("smartlink_sidebar_collapsed");
  }
} catch (_) {}

export const LIGHT_PRESETS = [
  {
    id: "cream",
    name: "Cream",
    isDefault: true,
    colors: { bg: "#FAF7F2", surface: "#FFFFFF", surface2: "#F3EDE4", border: "#E8DFD3" },
  },
  {
    id: "paper",
    name: "Paper",
    colors: { bg: "#FFFFFF", surface: "#FFFFFF", surface2: "#F5F5F4", border: "#E7E5E4" },
  },
  {
    id: "sand",
    name: "Sand",
    colors: { bg: "#F2E9DC", surface: "#FBF6EE", surface2: "#E9DCC8", border: "#DCCBB0" },
  },
  {
    id: "stone",
    name: "Stone",
    colors: { bg: "#F3F2EF", surface: "#FFFFFF", surface2: "#E9E7E2", border: "#DAD7D0" },
  },
];

export const DARK_PRESETS = [
  {
    id: "espresso",
    name: "Espresso",
    isDefault: true,
    colors: { bg: "#1F1814", surface: "#292019", surface2: "#33281F", border: "#43362B" },
  },
  {
    id: "charcoal",
    name: "Charcoal",
    colors: { bg: "#171717", surface: "#212121", surface2: "#2B2B2B", border: "#3A3A3A" },
  },
];

export const ACCENT_PRESETS = [
  {
    id: "brown",
    name: "Brown",
    light: { color: "#7A4A2B", hover: "#633A20", onPrimary: "#FFFFFF" },
    dark: { color: "#D9A066", hover: "#E3B47F", onPrimary: "#1C1511" },
  },
  {
    id: "terracotta",
    name: "Terracotta",
    light: { color: "#B4552D", hover: "#963F1E", onPrimary: "#FFFFFF" },
    dark: { color: "#E58B65", hover: "#ECA384", onPrimary: "#1C1511" },
  },
  {
    id: "olive",
    name: "Olive",
    light: { color: "#6B7A3A", hover: "#566230", onPrimary: "#FFFFFF" },
    dark: { color: "#A2B67C", hover: "#B5C695", onPrimary: "#1C1511" },
  },
  {
    id: "forest",
    name: "Forest",
    light: { color: "#2F6B4F", hover: "#255641", onPrimary: "#FFFFFF" },
    dark: { color: "#6EBA96", hover: "#86C8A8", onPrimary: "#1C1511" },
  },
  {
    id: "amber",
    name: "Amber",
    light: { color: "#9A6412", hover: "#7F520E", onPrimary: "#FFFFFF" },
    dark: { color: "#E5A852", hover: "#EDB96E", onPrimary: "#1C1511" },
  },
  {
    id: "slate-blue",
    name: "Slate blue",
    light: { color: "#3F5B73", hover: "#324A5F", onPrimary: "#FFFFFF" },
    dark: { color: "#7FA3C2", hover: "#96B5D0", onPrimary: "#1C1511" },
  },
];

export const DEFAULT_APPEARANCE = {
  themeMode: "light",
  background: "cream",
  accent: "brown",
  density: "comfortable",
  sidebarDefault: "expanded",
  // Aliases for backwards compatibility:
  theme: "light",
  preset: "cream",
  sidebar: "expanded",
};

export function resolveEffectiveTheme(themeMode) {
  const mode = themeMode || "light";
  if (mode === "system") {
    if (typeof window !== "undefined" && window.matchMedia) {
      return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    return "light";
  }
  return mode === "dark" ? "dark" : "light";
}

export function resolveEffectivePreset(themeMode, background) {
  const effTheme = resolveEffectiveTheme(themeMode);
  if (effTheme === "dark") {
    if (DARK_PRESETS.some((p) => p.id === background)) return background;
    return "espresso";
  }
  if (LIGHT_PRESETS.some((p) => p.id === background)) return background;
  return "cream";
}

export function normalizeAppearance(raw) {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_APPEARANCE };

  const themeMode = ["light", "dark", "system"].includes(raw.themeMode || raw.theme)
    ? (raw.themeMode || raw.theme)
    : "light";

  const effTheme = resolveEffectiveTheme(themeMode);
  const rawBg = raw.background || raw.preset || raw.bg;
  let background = rawBg || (effTheme === "dark" ? "espresso" : "cream");

  if (effTheme === "dark") {
    if (!DARK_PRESETS.some((p) => p.id === background)) background = "espresso";
  } else {
    if (!LIGHT_PRESETS.some((p) => p.id === background)) background = "cream";
  }

  const accent = ACCENT_PRESETS.some((a) => a.id === raw.accent) ? raw.accent : "brown";
  const density = raw.density === "compact" ? "compact" : "comfortable";
  const sidebarDefault =
    raw.sidebarDefault === "collapsed" || raw.sidebar === "collapsed" ? "collapsed" : "expanded";

  return {
    themeMode,
    background,
    accent,
    density,
    sidebarDefault,
    theme: themeMode,
    preset: background,
    sidebar: sidebarDefault,
  };
}

export function applyAppearanceToDom(appObj) {
  if (typeof document === "undefined") return;
  const docEl = document.documentElement;
  const effTheme = resolveEffectiveTheme(appObj.themeMode || appObj.theme);
  const effPreset = resolveEffectivePreset(effTheme, appObj.background || appObj.preset);

  docEl.setAttribute("data-theme", effTheme);
  docEl.setAttribute("data-preset", effPreset);
  docEl.setAttribute("data-bg", effPreset);
  docEl.setAttribute("data-accent", appObj.accent || "brown");
  docEl.setAttribute("data-density", appObj.density || "comfortable");

  const isCollapsed =
    appObj.sidebarDefault === "collapsed" || appObj.sidebar === "collapsed";
  if (isCollapsed) {
    docEl.classList.add("sidebar-default-collapsed");
  } else {
    docEl.classList.remove("sidebar-default-collapsed");
  }
}

function getInitialState() {
  try {
    if (typeof localStorage !== "undefined") {
      const token = localStorage.getItem("token");
      const userRaw = localStorage.getItem("user");
      if (token && userRaw) {
        const user = JSON.parse(userRaw);
        const userId = user._id || user.userId || user.id;
        if (userId) {
          const cached = localStorage.getItem(getUserAppearanceKey(userId));
          if (cached) {
            return {
              appearance: normalizeAppearance(JSON.parse(cached)),
              activeUserId: userId,
            };
          }
          if (user.appearance) {
            return {
              appearance: normalizeAppearance(user.appearance),
              activeUserId: userId,
            };
          }
          return {
            appearance: { ...DEFAULT_APPEARANCE },
            activeUserId: userId,
          };
        }
      }

      // Logged-out initial state: check smartlink_public_mode (default: light)
      const publicMode = localStorage.getItem(PUBLIC_MODE_KEY);
      if (publicMode === "dark") {
        return {
          appearance: normalizeAppearance({
            themeMode: "dark",
            background: "espresso",
            accent: "brown",
            density: "comfortable",
            sidebarDefault: "expanded",
          }),
          activeUserId: null,
        };
      }
    }
  } catch (_) {}

  return {
    appearance: { ...DEFAULT_APPEARANCE },
    activeUserId: null,
  };
}

const AppearanceContext = createContext({
  ...DEFAULT_APPEARANCE,
  effectiveTheme: "light",
  effectivePreset: "cream",
  effectiveBackground: "cream",
  setTheme: () => {},
  setThemeMode: () => {},
  setPreset: () => {},
  setBackground: () => {},
  setBg: () => {},
  setAccent: () => {},
  setDensity: () => {},
  setSidebar: () => {},
  setSidebarDefault: () => {},
  updateAppearance: () => {},
  loadUserPreferences: () => {},
  resetToDefault: () => {},
  togglePublicMode: () => {},
  activeUserId: null,
  setActiveUserId: () => {},
});

export const AppearanceProvider = ({ children }) => {
  const [initial] = useState(() => getInitialState());
  const [activeUserId, setActiveUserId] = useState(initial.activeUserId);
  const [appearance, setAppearance] = useState(initial.appearance);

  const [systemIsDark, setSystemIsDark] = useState(() => {
    if (typeof window !== "undefined" && window.matchMedia) {
      return window.matchMedia("(prefers-color-scheme: dark)").matches;
    }
    return false;
  });

  // Listen to OS theme changes
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e) => setSystemIsDark(e.matches);

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", handler);
      return () => mediaQuery.removeEventListener("change", handler);
    } else if (mediaQuery.addListener) {
      mediaQuery.addListener(handler);
      return () => mediaQuery.removeListener(handler);
    }
  }, []);

  const effectiveTheme =
    appearance.themeMode === "system"
      ? systemIsDark
        ? "dark"
        : "light"
      : resolveEffectiveTheme(appearance.themeMode);

  const effectivePreset = resolveEffectivePreset(effectiveTheme, appearance.background);

  // Apply DOM attributes on appearance state changes
  useEffect(() => {
    applyAppearanceToDom(appearance);
  }, [appearance, effectiveTheme, effectivePreset]);

  // Load preferences for a specific user
  const loadUserPreferences = useCallback(async (userId, token, initialObj) => {
    if (!userId) return;
    setActiveUserId(userId);

    // 1. Check local cache (smartlink_appearance_<userId>)
    let cachedApp = null;
    try {
      const cached = localStorage.getItem(getUserAppearanceKey(userId));
      if (cached) {
        cachedApp = normalizeAppearance(JSON.parse(cached));
      }
    } catch (_) {}

    if (cachedApp) {
      setAppearance(cachedApp);
      applyAppearanceToDom(cachedApp);
    } else if (initialObj) {
      const norm = normalizeAppearance(initialObj);
      setAppearance(norm);
      applyAppearanceToDom(norm);
      try {
        localStorage.setItem(getUserAppearanceKey(userId), JSON.stringify(norm));
      } catch (_) {}
    } else {
      const def = { ...DEFAULT_APPEARANCE };
      setAppearance(def);
      applyAppearanceToDom(def);
      try {
        localStorage.setItem(getUserAppearanceKey(userId), JSON.stringify(def));
      } catch (_) {}
    }

    // 2. Fetch fresh preferences from backend
    const authToken = token || (typeof localStorage !== "undefined" ? localStorage.getItem("token") : null);
    if (authToken) {
      try {
        const res = await axios
          .get(`${API_BASE}/api/v1/users/preferences`, {
            headers: { Authorization: `Bearer ${authToken}` },
          })
          .catch(() =>
            axios.get(`${API_BASE}/api/v1/users/preferences`, {
              headers: { Authorization: `Bearer ${authToken}` },
            })
          );

        if (res?.data?.success && (res.data.preferences || res.data.appearance)) {
          const serverApp = normalizeAppearance(res.data.preferences || res.data.appearance);
          setAppearance(serverApp);
          applyAppearanceToDom(serverApp);
          try {
            localStorage.setItem(getUserAppearanceKey(userId), JSON.stringify(serverApp));
          } catch (_) {}
        }
      } catch (_) {}
    }
  }, []);

  // Reset to default on logout
  const resetToDefault = useCallback(() => {
    setActiveUserId(null);

    let publicMode = "light";
    try {
      publicMode = localStorage.getItem(PUBLIC_MODE_KEY) || "light";
    } catch (_) {}

    const nextApp = normalizeAppearance({
      themeMode: publicMode === "dark" ? "dark" : "light",
      background: publicMode === "dark" ? "espresso" : "cream",
      accent: "brown",
      density: "comfortable",
      sidebarDefault: "expanded",
    });

    setAppearance(nextApp);
    applyAppearanceToDom(nextApp);
  }, []);

  // Marketing navbar public toggle for logged-out pages
  const togglePublicMode = useCallback(() => {
    let currentMode = "light";
    try {
      currentMode = localStorage.getItem(PUBLIC_MODE_KEY) || "light";
    } catch (_) {}

    const nextMode = currentMode === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(PUBLIC_MODE_KEY, nextMode);
    } catch (_) {}

    const nextApp = normalizeAppearance({
      themeMode: nextMode,
      background: nextMode === "dark" ? "espresso" : "cream",
      accent: "brown",
      density: "comfortable",
      sidebarDefault: "expanded",
    });

    setAppearance(nextApp);
    applyAppearanceToDom(nextApp);
  }, []);

  // Update appearance (immediately applies & syncs via PATCH)
  const updateAppearance = useCallback(
    (updates) => {
      setAppearance((prev) => {
        const themeMode =
          updates.themeMode !== undefined
            ? updates.themeMode
            : updates.theme !== undefined
            ? updates.theme
            : prev.themeMode;

        let background =
          updates.background !== undefined
            ? updates.background
            : updates.preset !== undefined
            ? updates.preset
            : updates.bg !== undefined
            ? updates.bg
            : prev.background;

        const accent = updates.accent !== undefined ? updates.accent : prev.accent;
        const density = updates.density !== undefined ? updates.density : prev.density;
        const sidebarDefault =
          updates.sidebarDefault !== undefined
            ? updates.sidebarDefault
            : updates.sidebar !== undefined
            ? updates.sidebar
            : prev.sidebarDefault;

        // Auto-adjust background if theme changed to incompatible mode
        const effTheme = resolveEffectiveTheme(themeMode);
        if (effTheme === "dark" && !DARK_PRESETS.some((p) => p.id === background)) {
          background = "espresso";
        } else if (effTheme === "light" && !LIGHT_PRESETS.some((p) => p.id === background)) {
          background = "cream";
        }

        const next = normalizeAppearance({
          themeMode,
          background,
          accent,
          density,
          sidebarDefault,
        });

        // Immediately apply to DOM
        applyAppearanceToDom(next);

        // Find active userId and token
        let userId = activeUserId;
        let token = null;
        try {
          token = localStorage.getItem("token");
          if (!userId) {
            const userRaw = localStorage.getItem("user");
            if (userRaw) {
              const u = JSON.parse(userRaw);
              userId = u._id || u.userId || u.id;
            }
          }
        } catch (_) {}

        if (userId) {
          // Persist to per-user cache
          try {
            localStorage.setItem(getUserAppearanceKey(userId), JSON.stringify(next));
          } catch (_) {}

          // Save to backend PATCH
          if (token) {
            const payload = {
              themeMode: next.themeMode,
              background: next.background,
              accent: next.accent,
              density: next.density,
              sidebarDefault: next.sidebarDefault,
            };
            axios
              .patch(`${API_BASE}/api/v1/users/preferences`, payload, {
                headers: { Authorization: `Bearer ${token}` },
              })
              .catch(() => {
                axios
                  .patch(`${API_BASE}/api/v1/users/preferences`, payload, {
                    headers: { Authorization: `Bearer ${token}` },
                  })
                  .catch(() => {});
              });
          }
        } else {
          // Logged-out update (public mode toggle)
          try {
            localStorage.setItem(PUBLIC_MODE_KEY, next.themeMode);
          } catch (_) {}
        }

        return next;
      });
    },
    [activeUserId]
  );

  const setTheme = useCallback((theme) => updateAppearance({ themeMode: theme }), [updateAppearance]);
  const setThemeMode = useCallback((themeMode) => updateAppearance({ themeMode }), [updateAppearance]);
  const setPreset = useCallback((preset) => updateAppearance({ background: preset }), [updateAppearance]);
  const setBackground = useCallback((background) => updateAppearance({ background }), [updateAppearance]);
  const setBg = useCallback((bg) => updateAppearance({ background: bg }), [updateAppearance]);
  const setAccent = useCallback((accent) => updateAppearance({ accent }), [updateAppearance]);
  const setDensity = useCallback((density) => updateAppearance({ density }), [updateAppearance]);
  const setSidebar = useCallback((sidebar) => updateAppearance({ sidebarDefault: sidebar }), [updateAppearance]);
  const setSidebarDefault = useCallback((sidebarDefault) => updateAppearance({ sidebarDefault }), [updateAppearance]);

  const contextValue = {
    ...appearance,
    themeMode: appearance.themeMode,
    theme: appearance.themeMode, // alias
    background: appearance.background,
    preset: appearance.background, // alias
    bg: appearance.background, // alias
    accent: appearance.accent,
    density: appearance.density,
    sidebarDefault: appearance.sidebarDefault,
    sidebar: appearance.sidebarDefault, // alias
    effectiveTheme,
    effectivePreset,
    effectiveBackground: effectivePreset,
    setTheme,
    setThemeMode,
    setPreset,
    setBackground,
    setBg,
    setAccent,
    setDensity,
    setSidebar,
    setSidebarDefault,
    updateAppearance,
    loadUserPreferences,
    resetToDefault,
    togglePublicMode,
    activeUserId,
    setActiveUserId,
  };

  return (
    <AppearanceContext.Provider value={contextValue}>
      {children}
    </AppearanceContext.Provider>
  );
};

export const useAppearance = () => useContext(AppearanceContext);
export const useTheme = () => useContext(AppearanceContext);

export default AppearanceContext;
