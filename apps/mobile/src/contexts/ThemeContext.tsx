import * as SecureStore from "expo-secure-store";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode
} from "react";

export type ThemeMode = "light" | "dark";

export interface ThemeColors {
  canvas: string;
  card: string;
  cardSecondary: string;
  textPrimary: string;
  textSecondary: string;
  headingBlue: string;
  softBlue: string;
  border: string;
  divider: string;
  dockBg: string;
  royalBlue: string;
  orange: string;
  amber: string;
  dangerBg: string;
  dangerBorder: string;
  dangerText: string;
  successBg: string;
  successBorder: string;
  successText: string;
}

export const LIGHT_COLORS: ThemeColors = {
  canvas: "#F2F6FC",
  card: "#FFFFFF",
  cardSecondary: "#F1F5F9",
  textPrimary: "#0B1426",
  textSecondary: "#475569",
  headingBlue: "#0B3B8C",
  softBlue: "#E8F0FC",
  border: "#E4ECF7",
  divider: "#ECF1F8",
  dockBg: "#0B3B8C",
  royalBlue: "#0B3B8C",
  orange: "#F06E00",
  amber: "#F59E0B",
  dangerBg: "#FEF2F2",
  dangerBorder: "#FECACA",
  dangerText: "#991B1B",
  successBg: "#ECFDF5",
  successBorder: "#A7F3D0",
  successText: "#065F46"
};

export const DARK_COLORS: ThemeColors = {
  canvas: "#081121",
  card: "#111D33",
  cardSecondary: "#182744",
  textPrimary: "#F1F5F9",
  textSecondary: "#94A3B8",
  headingBlue: "#7CB3FF",
  softBlue: "#1B2E54",
  border: "#223557",
  divider: "#1E2F4D",
  dockBg: "#0D2554",
  royalBlue: "#0B3B8C",
  orange: "#F06E00",
  amber: "#F59E0B",
  dangerBg: "rgba(239, 68, 68, 0.14)",
  dangerBorder: "rgba(239, 68, 68, 0.35)",
  dangerText: "#FCA5A5",
  successBg: "rgba(16, 185, 129, 0.14)",
  successBorder: "rgba(16, 185, 129, 0.35)",
  successText: "#6EE7B7"
};

const STORAGE_KEY = "micapa_theme_mode";

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  toggleTheme: () => void;
  setThemeMode: (next: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>("light");

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const stored = await SecureStore.getItemAsync(STORAGE_KEY);
        if (mounted && (stored === "dark" || stored === "light")) {
          setMode(stored);
        }
      } catch {
        // Ignorar errores de almacenamiento al leer preferencia de tema
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const setThemeMode = useCallback((next: ThemeMode) => {
    setMode(next);
    void SecureStore.setItemAsync(STORAGE_KEY, next).catch(() => {
      // Silencioso en entornos sin SecureStore
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setMode((prev) => {
      const next: ThemeMode = prev === "dark" ? "light" : "dark";
      void SecureStore.setItemAsync(STORAGE_KEY, next).catch(() => {
        // Silencioso
      });
      return next;
    });
  }, []);

  const isDark = mode === "dark";
  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;

  return (
    <ThemeContext.Provider
      value={{ mode, isDark, colors, toggleTheme, setThemeMode }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      mode: "light",
      isDark: false,
      colors: LIGHT_COLORS,
      toggleTheme: () => {},
      setThemeMode: () => {}
    };
  }
  return ctx;
}
