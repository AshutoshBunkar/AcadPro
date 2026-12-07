import { createTheme } from "@mui/material/styles";

export function workspaceTheme(mode) {
  const dark = mode === "dark";
  return createTheme({
    palette: {
      mode,
      primary: { main: dark ? "#6fe0c8" : "#00695e" },
      secondary: { main: dark ? "#a0e8be" : "#356046" },
      background: { default: dark ? "#0f1717" : "#f7f6f1", paper: dark ? "#182323" : "#ffffff" },
      text: { primary: dark ? "#eaf4f1" : "#192d2a", secondary: dark ? "#b0c5be" : "#526460" },
      divider: dark ? "#405450" : "#ced9d3",
    },
    shape: { borderRadius: 16 },
    typography: { fontFamily: '"Geist Variable", system-ui, sans-serif', button: { textTransform: "none" } },
  });
}
