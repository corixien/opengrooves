import { useEffect, useState } from "react";
import { Link, NavLink, Route, Routes } from "react-router-dom";
import { useSpaceHotkey } from "./audio/playback";
import { toggleDrawer, useDrawer } from "./drawer";
import { startOffline } from "./offline";
import { Select } from "./components/Select";
import { useI18n, type Lang } from "./i18n";
import { EditorPage } from "./pages/EditorPage";
import { GroovePage } from "./pages/GroovePage";
import { Home } from "./pages/Home";
import { store, type Theme } from "./storage";

function initialTheme(): Theme {
  return store.getTheme() ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
}

export function App() {
  const { t, lang, setLang } = useI18n();
  const [theme, setTheme] = useState<Theme>(initialTheme);
  useSpaceHotkey();
  const drawer = useDrawer();
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    store.setTheme(theme);
  }, [theme]);
  useEffect(() => {
    document.documentElement.dataset.drawer = drawer;
  }, [drawer]);
  useEffect(() => startOffline(), []);

  return (
    <>
      <header className={`topbar${drawer === "menu" ? " open" : ""}`}>
        <div className="container bar">
          <Link to="/" className="logo">
            <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden="true">
              <rect className="bg" width="32" height="32" rx="8" />
              <rect x="7" y="9" width="4.5" height="14" rx="1" />
              <rect x="13.75" y="13" width="4.5" height="10" rx="1" />
              <rect x="20.5" y="11" width="4.5" height="12" rx="1" />
            </svg>
            Open<b>grooves</b>
          </Link>
          <nav>
            <NavLink to="/" end>{t("navHome")}</NavLink>
            <NavLink to="/new">{t("navNew")}</NavLink>
          </nav>
          <span className="spacer" />
          <Select
            className="lang"
            alignRight
            label="Language"
            value={lang}
            onChange={(l) => setLang(l as Lang)}
            options={[
              { value: "de", label: "Deutsch" },
              { value: "en", label: "English" },
            ]}
          />
          <Select
            className="theme"
            alignRight
            label="Theme"
            value={theme}
            onChange={(v) => setTheme(v as Theme)}
            options={[
              { value: "light", label: t("themeLight") },
              { value: "dark", label: t("themeDark") },
            ]}
          />
          <button
            type="button"
            className="btn icon rail-menu"
            aria-expanded={drawer === "menu"}
            aria-label={t("menuToggle")}
            title={t("menuToggle")}
            onClick={() => toggleDrawer("menu")}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M2.5 4h11M2.5 8h11M2.5 12h11" />
            </svg>
          </button>
        </div>
      </header>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/new" element={<EditorPage />} />
        <Route path="/edit/:id" element={<EditorPage />} />
        <Route path="/g/:id" element={<GroovePage />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </>
  );
}
