
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

const ThemeContext = createContext(null);

export const THEMES = {
  sage: {
    id: "sage",
    name: "Sage Green",
    accent: "#668B79",
    accentDark: "#426957",
    accentLight: "#E5EEE8",
    accentBorder: "#C9DCCF",
    sidebarBg: "#101113",
    sidebarSurface: "#292A2D",
  },
  ocean: {
    id: "ocean",
    name: "Ocean Blue",
    accent: "#6489AB",
    accentDark: "#426582",
    accentLight: "#E5EDF4",
    accentBorder: "#C8D9E8",
    sidebarBg: "#101113",
    sidebarSurface: "#292A2D",
  },
  terracotta: {
    id: "terracotta",
    name: "Terracotta",
    accent: "#BB806B",
    accentDark: "#925C49",
    accentLight: "#F3E8E2",
    accentBorder: "#E8CFC3",
    sidebarBg: "#101113",
    sidebarSurface: "#292A2D",
  },
  lavender: {
    id: "lavender",
    name: "Lavender",
    accent: "#9184B5",
    accentDark: "#6E608F",
    accentLight: "#EEEAF5",
    accentBorder: "#D9D0E9",
    sidebarBg: "#101113",
    sidebarSurface: "#292A2D",
  },
  olive: {
    id: "olive",
    name: "Olive",
    accent: "#92935F",
    accentDark: "#6E7142",
    accentLight: "#EFF0E2",
    accentBorder: "#DADCC1",
    sidebarBg: "#101113",
    sidebarSurface: "#292A2D",
  },
  rose: {
    id: "rose",
    name: "Rose",
    accent: "#B77E91",
    accentDark: "#92596D",
    accentLight: "#F3E8EC",
    accentBorder: "#E9CFD8",
    sidebarBg: "#101113",
    sidebarSurface: "#292A2D",
  },
  teal: {
    id: "teal",
    name: "Teal",
    accent: "#57958F",
    accentDark: "#36736D",
    accentLight: "#E1EFED",
    accentBorder: "#C4DFDC",
    sidebarBg: "#101113",
    sidebarSurface: "#292A2D",
  },
  amber: {
    id: "amber",
    name: "Amber",
    accent: "#B28A4F",
    accentDark: "#87662F",
    accentLight: "#F4EDDF",
    accentBorder: "#E7D9BD",
    sidebarBg: "#101113",
    sidebarSurface: "#292A2D",
  },
};

const ACCENT_STORAGE_KEY = "churchdesk-accent-theme";
const MODE_STORAGE_KEY = "churchdesk-color-mode";

const DEFAULT_THEME = "sage";
const DEFAULT_MODE = "light";

function readStorage(key, fallback) {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

function getSavedTheme() {
  const saved = readStorage(ACCENT_STORAGE_KEY, DEFAULT_THEME);
  return THEMES[saved] ? saved : DEFAULT_THEME;
}

function getSavedMode() {
  const saved = readStorage(MODE_STORAGE_KEY, DEFAULT_MODE);
  return saved === "dark" ? "dark" : "light";
}

function hexToRgb(hex) {
  const value = hex.replace("#", "");

  const red = parseInt(value.substring(0, 2), 16);
  const green = parseInt(value.substring(2, 4), 16);
  const blue = parseInt(value.substring(4, 6), 16);

  return `${red}, ${green}, ${blue}`;
}

function applyTheme(themeId) {
  const theme = THEMES[themeId] || THEMES[DEFAULT_THEME];
  const root = document.documentElement;

  root.dataset.theme = theme.id;

  root.style.setProperty("--accent", theme.accent);
  root.style.setProperty("--accent-dark", theme.accentDark);
  root.style.setProperty("--accent-light", theme.accentLight);
  root.style.setProperty("--accent-border", theme.accentBorder);
  root.style.setProperty("--accent-rgb", hexToRgb(theme.accent));

  root.style.setProperty("--sidebar-bg", theme.sidebarBg);
  root.style.setProperty("--sidebar-surface", theme.sidebarSurface);
}

function applyMode(mode) {
  document.documentElement.dataset.mode = mode;
  document.documentElement.style.colorScheme = mode;
}

const initialTheme = getSavedTheme();
const initialMode = getSavedMode();

applyTheme(initialTheme);
applyMode(initialMode);

export function ThemeProvider({ children }) {
  const [themeId, setThemeId] = useState(initialTheme);
  const [mode, setMode] = useState(initialMode);

  const setTheme = useCallback((nextTheme) => {
    if (!THEMES[nextTheme]) return;

    setThemeId(nextTheme);
    applyTheme(nextTheme);

    try {
      localStorage.setItem(ACCENT_STORAGE_KEY, nextTheme);
    } catch {
      // The theme remains active for this session.
    }
  }, []);

  const setColorMode = useCallback((nextMode) => {
    if (nextMode !== "light" && nextMode !== "dark") return;

    setMode(nextMode);
    applyMode(nextMode);

    try {
      localStorage.setItem(MODE_STORAGE_KEY, nextMode);
    } catch {
      // The mode remains active for this session.
    }
  }, []);

  const toggleMode = useCallback(() => {
    setColorMode(mode === "dark" ? "light" : "dark");
  }, [mode, setColorMode]);

  const currentTheme = THEMES[themeId];

  const value = useMemo(
    () => ({
      themeId,
      theme: currentTheme,
      themes: Object.values(THEMES),
      setTheme,

      mode,
      colorMode: mode,
      isDark: mode === "dark",
      setColorMode,
      setMode: setColorMode,
      toggleMode,
    }),
    [themeId, currentTheme, setTheme, mode, setColorMode, toggleMode],
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider.");
  }

  return context;
}
