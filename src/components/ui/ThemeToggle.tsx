"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Globe, Moon, Sun } from "lucide-react";

export type Theme = "light" | "dark";
export type Lang = "ka" | "en";

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  lang: Lang;
  toggleLang: () => void;
  setLang: (lang: Lang) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const THEME_STORAGE_KEY = "athletenet-theme";
const LANG_STORAGE_KEY = "athletenet-lang";
const emptySubscribe = () => () => {};

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("light");
  const [lang, setLangState] = useState<Lang>("ka");

  useEffect(() => {
    const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    const storedLang = window.localStorage.getItem(LANG_STORAGE_KEY);

    if (storedTheme === "light" || storedTheme === "dark") {
      setThemeState(storedTheme);
    }
    if (storedLang === "ka" || storedLang === "en") {
      setLangState(storedLang);
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setTheme = (next: Theme) => {
    setThemeState(next);
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const setLang = (next: Lang) => {
    setLangState(next);
    window.localStorage.setItem(LANG_STORAGE_KEY, next);
    document.documentElement.lang = next;
  };

  const toggleLang = () => {
    setLang(lang === "ka" ? "en" : "ka");
  };

  return (
    <ThemeContext.Provider
      value={{ theme, toggleTheme, setTheme, lang, toggleLang, setLang }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}

export function ThemeToggle({
  className = "",
  showLang = false,
}: {
  className?: string;
  showLang?: boolean;
}) {
  const { theme, toggleTheme, lang, toggleLang } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      {showLang && (
        <button
          type="button"
          onClick={toggleLang}
          aria-label="Toggle language"
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-bold tracking-wider text-[var(--text-primary)] transition hover:border-[var(--accent)]"
        >
          <Globe className="h-3.5 w-3.5 text-[var(--accent-strong)]" />
          <span>{mounted ? lang.toUpperCase() : "KA"}</span>
        </button>
      )}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label="Toggle color theme"
        title={
          mounted
            ? theme === "dark"
              ? "Switch to Light Workspace"
              : "Switch to Dark Obsidian"
            : "Toggle theme"
        }
        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition hover:border-[var(--accent)]"
      >
        {mounted && theme === "dark" ? (
          <Sun className="h-4 w-4 text-[var(--accent)]" />
        ) : (
          <Moon className="h-4 w-4 text-[var(--text-secondary)]" />
        )}
      </button>
    </div>
  );
}
