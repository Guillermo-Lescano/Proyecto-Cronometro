import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { useColorScheme } from "@mui/material/styles";
import LightModeIcon from "@mui/icons-material/LightMode";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import SettingsBrightnessIcon from "@mui/icons-material/SettingsBrightness";

type Mode = "light" | "dark" | "system";

// Selector de apariencia: Claro / Oscuro / Sistema. MUI guarda la
// elección en localStorage (clave "mui-mode") y la restaura al abrir.
export default function ThemeModeSelector() {
  const { mode, setMode } = useColorScheme();

  // En el primer render el modo todavía no se leyó del almacenamiento.
  if (!mode) return null;

  return (
    <ToggleButtonGroup
      exclusive
      fullWidth
      color="primary"
      value={mode}
      onChange={(_, next: Mode | null) => {
        if (next) setMode(next);
      }}
      aria-label="Apariencia"
    >
      <ToggleButton value="light" sx={{ minHeight: 48, gap: 1 }}>
        <LightModeIcon fontSize="small" />
        Claro
      </ToggleButton>
      <ToggleButton value="dark" sx={{ minHeight: 48, gap: 1 }}>
        <DarkModeIcon fontSize="small" />
        Oscuro
      </ToggleButton>
      <ToggleButton value="system" sx={{ minHeight: 48, gap: 1 }}>
        <SettingsBrightnessIcon fontSize="small" />
        Sistema
      </ToggleButton>
    </ToggleButtonGroup>
  );
}
