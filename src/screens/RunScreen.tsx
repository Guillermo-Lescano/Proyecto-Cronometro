import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import PauseIcon from "@mui/icons-material/Pause";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import SettingsIcon from "@mui/icons-material/Settings";
import type { ScreenProps } from "../types";
import { useTimerStore } from "../store/TimerStoreContext";
import { useWakeLock } from "../hooks/useWakeLock";
import LaneCard from "../components/LaneCard";
import { formatClock } from "../utils/time";
import { tabularNums } from "../theme";

function vibrate() {
  if ("vibrate" in navigator) {
    try {
      navigator.vibrate(30);
    } catch {
      // no-op
    }
  }
}

export default function RunScreen({ goTo }: ScreenProps) {
  const {
    run,
    config,
    getElapsedMs,
    toggleClock,
    splitLane,
    undoSplit,
    nextSwimmer,
    resetAll,
  } = useTimerStore();

  const clockRunning = !!run?.clock.running;
  // Pantalla encendida mientras el cronómetro corre; se libera al
  // pausar y se vuelve a pedir si la app vuelve a primer plano.
  useWakeLock(clockRunning);

  if (!run) {
    return (
      <Box sx={{ py: 4, textAlign: "center" }}>
        <Button variant="contained" onClick={() => goTo("config")}>
          Ir a Configuración
        </Button>
      </Box>
    );
  }

  const elapsed = getElapsedMs();
  const hasData = elapsed > 0 || run.lanes.some((lane) => lane.sp.length > 0);

  const handleLap = (index: number, meters: number) => {
    vibrate();
    splitLane(index, meters);
  };

  const handleReset = () => {
    if (!hasData) return;
    if (
      window.confirm("¿Reiniciar el cronómetro y borrar todos los parciales?")
    ) {
      resetAll();
    }
  };

  return (
    <Box>
      <Stack direction="row" spacing={1} sx={{ my: 1.5 }}>
        <Button variant="outlined" fullWidth onClick={() => goTo("results")}>
          Resultados
        </Button>
        <IconButton
          aria-label="Ajustes"
          onClick={() => goTo("config")}
          sx={{ border: "2px solid", borderColor: "divider" }}
        >
          <SettingsIcon />
        </IconButton>
      </Stack>

      <Box sx={{ textAlign: "center", my: 2 }}>
        <Typography
          component="div"
          sx={{
            fontWeight: 800,
            // Escala con el ancho del celular: ~58px en 360px, tope 88px.
            fontSize: "clamp(3rem, 16vw, 5.5rem)",
            lineHeight: 1,
            letterSpacing: "-0.02em",
            color: "primary.main",
            ...tabularNums,
          }}
        >
          {formatClock(elapsed)}
        </Typography>
        <Typography variant="caption" color="text.secondary" display="block">
          Sesión: {config.sessionMinutes}:00
        </Typography>

        <Stack
          direction="row"
          spacing={1.5}
          justifyContent="center"
          sx={{ mt: 1.5 }}
        >
          <Button
            variant="contained"
            color={clockRunning ? "secondary" : "primary"}
            startIcon={clockRunning ? <PauseIcon /> : <PlayArrowIcon />}
            onClick={toggleClock}
            sx={{ minWidth: 150, minHeight: 52, fontSize: 18 }}
          >
            {clockRunning ? "Pausar" : elapsed > 0 ? "Seguir" : "Iniciar"}
          </Button>
          <Button
            variant="outlined"
            startIcon={<RestartAltIcon />}
            onClick={handleReset}
            disabled={!hasData}
            sx={{ minHeight: 52 }}
          >
            Reset
          </Button>
        </Stack>
      </Box>

      <Box
        sx={{
          display: "grid",
          gap: 1.25,
          // Celular: 2 por fila. Pantallas anchas: lado a lado, los que
          // entren. En pantallas muy angostas, 1 por fila.
          gridTemplateColumns: {
            xs: "1fr 1fr",
            md: "repeat(auto-fit, minmax(260px, 1fr))",
          },
          "@media (max-width: 350px)": { gridTemplateColumns: "1fr" },
        }}
      >
        {run.lanes.map((lane, i) => (
          <LaneCard
            key={i}
            lane={lane}
            laneNumber={i + 1}
            clockRunning={clockRunning}
            onLap={(meters) => handleLap(i, meters)}
            onUndo={() => undoSplit(i)}
            onNextSwimmer={() => nextSwimmer(i)}
          />
        ))}
      </Box>
    </Box>
  );
}
