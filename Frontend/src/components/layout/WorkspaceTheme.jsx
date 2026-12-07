import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { ThemeProvider, useMediaQuery } from "@mui/material";
import { Appearance } from "../../context/appearance";
import { workspaceTheme } from "../../theme";

export function ThemeSelect() {
  return <Appearance.Consumer>{({ choice, change }) => (
    <select className="appearance-select" aria-label="Color theme" value={choice} onChange={e => change(e.target.value)}>
      <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
    </select>
  )}</Appearance.Consumer>;
}

export default function WorkspaceTheme({ children }) {
  const [choice, change] = useState(() => {
    try {
      const saved = localStorage.getItem("acadpro_theme") || localStorage.getItem("acadpro_admin_theme");
      return ["light", "dark"].includes(saved) ? saved : "system";
    } catch { return "system"; }
  });
  const prefersDark = useMediaQuery("(prefers-color-scheme: dark)");
  const mode = choice === "system" ? (prefersDark ? "dark" : "light") : choice;
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = mode;
    document.documentElement.classList.toggle("dark", mode === "dark");
  }, [mode]);
  useEffect(() => { try { localStorage.setItem("acadpro_theme", choice); } catch { /* Storage is optional. */ } }, [choice]);
  const theme = useMemo(() => workspaceTheme(mode), [mode]);
  return <Appearance.Provider value={{ choice, change }}><ThemeProvider theme={theme}>{children}</ThemeProvider></Appearance.Provider>;
}
