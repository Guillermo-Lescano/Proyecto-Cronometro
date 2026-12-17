import { createTheme } from "@mui/material/styles";
import type { PaletteOptions } from "@mui/material/styles";
import { brand } from "./config/brand";
import type { SchemeColors } from "./config/brand";

// Inter variable, empaquetada con @fontsource-variable/inter (se
// importa en main.tsx). El nombre de la familia es "Inter Variable".
const FONT_FAMILY =
  '"Inter Variable", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

// Para todo número que cambia en pantalla (cronómetro, tiempos de
// parciales, metros): cifras de ancho fijo, así los dígitos no
// "vibran" al actualizarse. Uso: sx={{ ...tabularNums }}
export const tabularNums = { fontVariantNumeric: "tabular-nums" } as const;

// Paleta de un modo (claro u oscuro) a partir de los colores de brand.ts.
function paletteFor(c: SchemeColors): PaletteOptions {
  return {
    primary: { main: c.primary, contrastText: c.onPrimary },
    // secondary.light = fondo suave para chips y estados seleccionados
    secondary: { main: c.secondary, light: c.accentSoft, contrastText: c.onSecondary },
    success: { main: c.success, contrastText: c.onSuccess },
    error: { main: c.error, contrastText: c.onError },
    warning: { main: c.warning, contrastText: c.onWarning },
    background: { default: c.background, paper: c.surface },
    text: { primary: c.text, secondary: c.textSecondary },
    divider: c.divider,
  };
}

// Modos con variables CSS (MUI v6): el tema trae los dos esquemas y el
// cambio de modo no vuelve a renderizar los componentes. El modo se
// marca con una clase "light" / "dark" en <html> (ver index.html).
const theme = createTheme({
  cssVariables: { colorSchemeSelector: "class" },
  colorSchemes: {
    light: { palette: paletteFor(brand.colors.light) },
    dark: { palette: paletteFor(brand.colors.dark) },
  },
  shape: {
    borderRadius: 12,
  },
  // Jerarquía tipográfica: el texto de apoyo (body2, caption, ayudas de
  // los campos) no baja de 14px.
  typography: {
    fontFamily: FONT_FAMILY,
    h5: { fontSize: "1.5rem", fontWeight: 700, lineHeight: 1.25, letterSpacing: "-0.01em" }, // títulos de pantalla
    h6: { fontSize: "1.125rem", fontWeight: 700, lineHeight: 1.3 }, // títulos de card
    subtitle1: { fontSize: "1rem", fontWeight: 700, lineHeight: 1.3 },
    body1: { fontSize: "1rem", lineHeight: 1.5 },
    body2: { fontSize: "0.875rem", lineHeight: 1.45 }, // texto secundario
    caption: { fontSize: "0.875rem", lineHeight: 1.4 }, // texto de apoyo
    button: { fontSize: "0.9375rem", fontWeight: 700, textTransform: "none" },
  },
  components: {
    // Todo lo tocable mide al menos 48px.
    MuiButton: {
      styleOverrides: {
        root: { minHeight: 48, borderRadius: 12 },
        sizeSmall: { fontSize: "0.875rem" },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: { minWidth: 48, minHeight: 48 },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { minHeight: 48 },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        // Seleccionado: fondo suave + aro del color primario (se nota
        // aunque haya mucho sol; el fondo solo es muy sutil).
        root: ({ theme }) => {
          const t = theme.vars || theme;
          return {
            minHeight: 48,
            "&.Mui-selected": {
              backgroundColor: t.palette.secondary.light,
              color: t.palette.text.primary,
              boxShadow: `inset 0 0 0 2px ${t.palette.primary.main}`,
              "&:hover": { backgroundColor: t.palette.secondary.light },
            },
          };
        },
      },
    },
    MuiFormHelperText: {
      styleOverrides: {
        root: { fontSize: "0.875rem" },
      },
    },
    // Cards y paneles: superficie del modo, borde fino y radio único
    // para toda la app (se cambia acá). Sin backgroundImage para que el
    // modo oscuro no aclare las superficies con el "overlay" de MUI.
    MuiPaper: {
      styleOverrides: {
        root: ({ theme }) => ({
          backgroundImage: "none",
          borderRadius: 16,
          border: `1px solid ${(theme.vars || theme).palette.divider}`,
        }),
        // Sombra suave solo en modo claro (tomada del color de texto del
        // tema); en oscuro las cards se separan por el borde.
        elevation1: ({ theme }) => ({
          boxShadow:
            "0 1px 2px rgba(var(--mui-palette-text-primaryChannel) / 0.06), 0 4px 14px rgba(var(--mui-palette-text-primaryChannel) / 0.08)",
          ...theme.applyStyles("dark", { boxShadow: "none" }),
        }),
      },
    },
  },
});

export default theme;