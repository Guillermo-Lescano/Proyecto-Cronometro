import React from "react";
import ReactDOM from "react-dom/client";
import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
// Fuente empaquetada con la app (sin CDN): la PWA tiene que andar offline.
import "@fontsource-variable/inter";
import theme from "./theme";
import App from "./App";

const rootEl = document.getElementById("root");
if (!rootEl) {
  throw new Error("No se encontró el elemento #root en index.html");
}

// Por defecto el modo sigue al sistema (prefers-color-scheme); el
// selector de Ajustes lo puede fijar en claro u oscuro.
ReactDOM.createRoot(rootEl).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline enableColorScheme />
      <App />
    </ThemeProvider>
  </React.StrictMode>,
);
