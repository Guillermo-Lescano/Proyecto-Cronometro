import { useState } from "react";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Paper from "@mui/material/Paper";
import Divider from "@mui/material/Divider";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import type { ScreenProps } from "../types";
import { useTimerStore } from "../store/TimerStoreContext";
import type { TimerConfig } from "../store/types";
import SwimmerList from "../components/SwimmerList";
import ThemeModeSelector from "../components/ThemeModeSelector";

const MAX_LANES = 10;
const MIN_LANES = 1;

export default function ConfigScreen({ goTo }: ScreenProps) {
  const { config, updateConfig, run, startRace, resetEverything } =
    useTimerStore();
  // Borrador del campo de duración: deja borrar el número mientras se
  // tipea sin que salte al valor anterior. null = mostrar lo guardado.
  const [sessionDraft, setSessionDraft] = useState<string | null>(null);

  const setSession = (raw: string) => {
    setSessionDraft(raw);
    const n = parseInt(raw, 10);
    if (Number.isFinite(n) && n > 0) {
      updateConfig((prev) => ({ ...prev, sessionMinutes: n }));
    }
  };

  const addLane = () => {
    updateConfig((prev: TimerConfig) =>
      prev.cfg.length >= MAX_LANES
        ? prev
        : {
            ...prev,
            cfg: [...prev.cfg, { team: "", stintM: 50, sw: ["", ""] }],
          },
    );
  };

  const removeLane = (i: number) => {
    const lane = config.cfg[i];
    if (config.cfg.length <= MIN_LANES) return;
    const hasData = lane.team.trim() || lane.sw.some((s) => s.trim());
    if (
      hasData &&
      !window.confirm(`¿Eliminar el andarivel ${i + 1} con sus datos?`)
    )
      return;
    updateConfig((prev) => ({
      ...prev,
      cfg: prev.cfg.filter((_, idx) => idx !== i),
    }));
  };

  const setTeam = (i: number, team: string) => {
    updateConfig((prev) => ({
      ...prev,
      cfg: prev.cfg.map((c, idx) => (idx === i ? { ...c, team } : c)),
    }));
  };

  const setStintM = (i: number, raw: string) => {
    const stintM = Math.max(0, parseInt(raw, 10) || 0);
    updateConfig((prev) => ({
      ...prev,
      cfg: prev.cfg.map((c, idx) => (idx === i ? { ...c, stintM } : c)),
    }));
  };

  const addSwimmer = (i: number) => {
    updateConfig((prev) => ({
      ...prev,
      cfg: prev.cfg.map((c, idx) =>
        idx === i ? { ...c, sw: [...c.sw, ""] } : c,
      ),
    }));
  };

  const removeSwimmer = (i: number, j: number) => {
    updateConfig((prev) => ({
      ...prev,
      cfg: prev.cfg.map((c, idx) =>
        idx === i && c.sw.length > 1
          ? { ...c, sw: c.sw.filter((_, k) => k !== j) }
          : c,
      ),
    }));
  };

  const setSwimmerName = (i: number, j: number, name: string) => {
    updateConfig((prev) => ({
      ...prev,
      cfg: prev.cfg.map((c, idx) =>
        idx === i ? { ...c, sw: c.sw.map((s, k) => (k === j ? name : s)) } : c,
      ),
    }));
  };

  // Mueve al nadador de la posición `from` a la posición `to`
  // (mismo criterio que arrayMove de dnd-kit, que usa SwimmerList
  // para mantener sus ids en el mismo orden).
  const reorderSwimmer = (i: number, from: number, to: number) => {
    updateConfig((prev) => ({
      ...prev,
      cfg: prev.cfg.map((c, idx) => {
        if (idx !== i) return c;
        if (from === to || from < 0 || to < 0) return c;
        if (from >= c.sw.length || to >= c.sw.length) return c;
        const sw = [...c.sw];
        const [moved] = sw.splice(from, 1);
        sw.splice(to, 0, moved);
        return { ...c, sw };
      }),
    }));
  };

  const handleStart = () => {
    const hasSplits = run?.lanes.some((lane) => lane.sp.length > 0);
    if (
      hasSplits &&
      !window.confirm("Hay parciales guardados. ¿Empezar de nuevo y borrarlos?")
    ) {
      return;
    }
    startRace();
    goTo("run");
  };

  const handleResetAll = () => {
    if (
      !window.confirm(
        "¿Reiniciar todo? Se borran andariveles, nadadores y parciales.",
      )
    )
      return;
    resetEverything();
    setSessionDraft(null);
  };

  return (
    <Box>
      <Typography variant="h5" sx={{ my: 1.5 }}>
        Configuración
      </Typography>

      <Paper sx={{ p: 1.5, mb: 1.5, borderRadius: 3 }}>
        <Typography variant="h6" sx={{ mb: 1 }}>
          Apariencia
        </Typography>
        <ThemeModeSelector />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          "Sistema" sigue el modo claro u oscuro del celular.
        </Typography>
      </Paper>

      <Paper sx={{ p: 1.5, mb: 1.5, borderRadius: 3 }}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <Typography sx={{ flex: 1 }}>
            Andariveles: <b>{config.cfg.length}</b>{" "}
            <Typography component="span" color="text.secondary" variant="body2">
              (máx. {MAX_LANES})
            </Typography>
          </Typography>
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={addLane}
            disabled={config.cfg.length >= MAX_LANES}
          >
            Agregar andarivel
          </Button>
        </Stack>

        <TextField
          sx={{ mt: 1.5 }}
          fullWidth
          type="number"
          label="Duración de la sesión (minutos)"
          helperText="Solo informativa: no detiene el cronómetro"
          value={sessionDraft ?? String(config.sessionMinutes)}
          onChange={(e) => setSession(e.target.value)}
          onBlur={() => setSessionDraft(null)}
          inputProps={{ min: 1, inputMode: "numeric" }}
        />
      </Paper>

      {config.cfg.map((lane, i) => (
        <Paper key={i} sx={{ p: 1.5, mb: 1.5, borderRadius: 3 }}>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
            <Typography variant="h6" sx={{ flex: 1, color: "warning.main" }}>
              Andarivel {i + 1}
            </Typography>
            <Button
              size="small"
              color="error"
              startIcon={<DeleteIcon />}
              onClick={() => removeLane(i)}
              disabled={config.cfg.length <= MIN_LANES}
            >
              Eliminar andarivel
            </Button>
          </Stack>

          <TextField
            fullWidth
            label="Equipo o club (opcional)"
            value={lane.team}
            onChange={(e) => setTeam(i, e.target.value)}
          />

          <Typography
            color="text.secondary"
            variant="body2"
            sx={{ mt: 1.5, mb: 1 }}
          >
            Nadadores en orden de turno (arrastrá el ícono ⠿ para cambiar el
            orden). "Metros/tirada": al llegar a esa distancia el turno pasa al
            siguiente nadador (0 = cambio manual, tocando el nombre en el
            cronómetro). Los nombres en blanco se ignoran.
          </Typography>

          <SwimmerList
            swimmers={lane.sw}
            onRename={(j, name) => setSwimmerName(i, j, name)}
            onRemove={(j) => removeSwimmer(i, j)}
            onMove={(from, to) => reorderSwimmer(i, from, to)}
          />

          <Stack
            direction="row"
            spacing={1}
            sx={{ mt: 1.5 }}
            alignItems="center"
          >
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => addSwimmer(i)}
              fullWidth
            >
              Agregar nadador
            </Button>
            <TextField
              sx={{ flex: "0 0 150px" }}
              size="small"
              type="number"
              label="Metros/tirada"
              value={lane.stintM}
              onChange={(e) => setStintM(i, e.target.value)}
              inputProps={{ min: 0, inputMode: "numeric" }}
            />
          </Stack>
        </Paper>
      ))}

      <Button
        variant="contained"
        color="primary"
        fullWidth
        size="large"
        onClick={handleStart}
      >
        COMENZAR
      </Button>

      {run && (
        <Button
          variant="outlined"
          fullWidth
          sx={{ mt: 1.5 }}
          onClick={() => goTo("run")}
        >
          Volver al cronómetro
        </Button>
      )}

      <Divider sx={{ my: 2, borderColor: "divider" }} />

      <Button
        variant="contained"
        color="error"
        fullWidth
        onClick={handleResetAll}
      >
        Reiniciar todo
      </Button>
    </Box>
  );
}
