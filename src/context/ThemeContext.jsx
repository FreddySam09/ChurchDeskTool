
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
    sidebarBg: "#202B26",
    sidebarSurface: "#293831",
  },
  ocean: {
    id: "ocean",
    name: "Ocean Blue",
    accent: "#6489AB",
    accentDark: "#426582",
    accentLight: "#E5EDF4",
    accentBorder: "#C8D9E8",
    sidebarBg: "#202832",
    sidebarSurface: "#293744",
  },
  terracotta: {
    id: "terracotta",
    name: "Terracotta",
    accent: "#BB806B",
    accentDark: "#925C49",
    accentLight: "#F3E8E2",
    accentBorder: "#E8CFC3",
    sidebarBg: "#302521",
    sidebarSurface: "#3C2F29",
  },
  lavender: {
    id: "lavender",
    name: "Lavender",
    accent: "#9184B5",
    accentDark: "#6E608F",
    accentLight: "#EEEAF5",
    accentBorder: "#D9D0E9",
    sidebarBg: "#282431",
    sidebarSurface: "#342F40",
  },
  olive: {
    id: "olive",
    name: "Olive",
    accent: "#92935F",
    accentDark: "#6E7142",
    accentLight: "#EFF0E2",
    accentBorder: "#DADCC1",
    sidebarBg: "#292A21",
    sidebarSurface: "#37382B",
  },
  rose: {
    id: "rose",
    name: "Rose",
    accent: "#B77E91",
    accentDark: "#92596D",
    accentLight: "#F3E8EC",
    accentBorder: "#E9CFD8",
    sidebarBg: "#30242A",
    sidebarSurface: "#3D2F36",
  },
  teal: {
    id: "teal",
    name: "Teal",
    accent: "#57958F",
    accentDark: "#36736D",
    accentLight: "#E1EFED",
    accentBorder: "#C4DFDC",
    sidebarBg: "#202B2A",
    sidebarSurface: "#293A38",
  },
  amber: {
    id: "amber",
    name: "Amber",
    accent: "#B28A4F",
    accentDark: "#87662F",
    accentLight: "#F4EDDF",
    accentBorder: "#E7D9BD",
    sidebarBg: "#2D2921",
    sidebarSurface: "#3A3429",
  },
};

const STORAGE_KEY = "churchdesk-accent-theme";
const DEFAULT_THEME = "sage";

function getSavedTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved && THEMES[saved] ? saved : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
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

  // Theme-aware sidebar colours
  root.style.setProperty("--sidebar-bg", theme.sidebarBg);
  root.style.setProperty("--sidebar-surface", theme.sidebarSurface);
}

const initialTheme = getSavedTheme();

applyTheme(initialTheme);

export function ThemeProvider({ children }) {
  const [themeId, setThemeId] = useState(initialTheme);

  const setTheme = useCallback((nextTheme) => {
    if (!THEMES[nextTheme]) return;

    setThemeId(nextTheme);
    applyTheme(nextTheme);

    try {
      localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch {
      // Theme still works for the current session.
    }
  }, []);

  const currentTheme = THEMES[themeId];

  const value = useMemo(
    () => ({
      themeId,
      theme: currentTheme,
      themes: Object.values(THEMES),
      setTheme,
    }),
    [themeId, currentTheme, setTheme]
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
    throw new Error("useTheme must be used inside ThemeProvider.");
  }

  return context;
}
