// Identidad visual de la app: el único archivo a tocar para cambiar de
// club (más el archivo del logo en /public). El tema de MUI, el HTML y,
// en el paso 4, el manifest de la PWA se arman a partir de acá.
//
// Tiene que ser datos puros (sin imports): también lo lee vite.config.ts.

export interface SchemeColors {
  background: string // fondo de la pantalla
  surface: string // cards y paneles
  primary: string // acciones principales
  onPrimary: string // texto sobre primary
  secondary: string // acentos
  onSecondary: string // texto sobre secondary
  accentSoft: string // fondos de chips y estados seleccionados
  text: string
  textSecondary: string
  divider: string
  success: string // "mejoró"
  onSuccess: string
  error: string // peligro, "empeoró"
  onError: string
  warning: string
  onWarning: string
}

export const brand = {
  name: "Crono Natación", // nombre de la app (título, manifest, encabezado)
  shortName: "Crono", // nombre corto de la PWA
  club: "Mi club", // nombre del club (se usa en el encabezado, paso 4)
  logo: { src: "/logo.svg", alt: "Logo del club" }, // archivo en /public (paso 4)

  // Paleta base. Todos los textos cumplen WCAG AA (4.5:1) sobre su fondo;
  // si cambiás un color, volvé a verificarlo. Se reajusta con el logo en
  // el paso 3.
  colors: {
    light: {
      background: "#F4F9FD",
      surface: "#FFFFFF",
      primary: "#0277BD",
      onPrimary: "#FFFFFF",
      secondary: "#4FC3F7",
      onSecondary: "#0B2540",
      accentSoft: "#E1F2FB",
      text: "#0B2540",
      textSecondary: "#4A6275",
      divider: "#D6E4EF",
      success: "#187E45",
      onSuccess: "#FFFFFF",
      error: "#C62828",
      onError: "#FFFFFF",
      warning: "#8A5A00",
      onWarning: "#FFFFFF",
    },
    dark: {
      background: "#0A1929",
      surface: "#11263C",
      primary: "#4FC3F7",
      onPrimary: "#0A1929",
      secondary: "#90CAF9",
      onSecondary: "#0A1929",
      accentSoft: "#1B3A57",
      text: "#EAF4FB",
      textSecondary: "#9DB4C5",
      divider: "#25415A",
      success: "#5FD18B",
      onSuccess: "#0A1929",
      error: "#FF8A80",
      onError: "#0A1929",
      warning: "#FFD54F",
      onWarning: "#0A1929",
    },
  } satisfies { light: SchemeColors; dark: SchemeColors },
};