import { useState } from "react";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Divider from "@mui/material/Divider";
import Snackbar from "@mui/material/Snackbar";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import StarIcon from "@mui/icons-material/Star";
import ShareIcon from "@mui/icons-material/Share";
import type { ScreenProps } from "../types";
import { useTimerStore } from "../store/TimerStoreContext";
import { formatElapsed } from "../utils/time";
import { laneMeters } from "../utils/lane";
import {
  laneToText,
  copyToClipboard,
  downloadCsv,
  swimmerRows,
  bestPartialsByMeters,
  isBestRow,
} from "../utils/export";
import { exportResultsPdf } from "../utils/pdf";

// Comparación contra el parcial anterior del mismo nadador y de la
// misma distancia, sin palabras: flecha hacia abajo + verde si fue
// más rápido, flecha hacia arriba + rojo si fue más lento. `hint` es
// el texto accesible de la flecha (lectores de pantalla y tooltip).
function diffDisplay(diffMs: number | null): {
  label: string;
  color: string;
  Icon: typeof ArrowDownwardIcon | null;
  hint?: string;
} {
  if (diffMs === null) {
    return { label: "sin comparación", color: "text.secondary", Icon: null };
  }
  const diffSec = diffMs / 1000;
  if (diffMs < 0) {
    return {
      label: `${diffSec.toFixed(2)} s`,
      color: "primary.main",
      Icon: ArrowDownwardIcon,
      hint: "Más rápido que su parcial anterior",
    };
  }
  if (diffMs > 0) {
    return {
      label: `+${diffSec.toFixed(2)} s`,
      color: "error.main",
      Icon: ArrowUpwardIcon,
      hint: "Más lento que su parcial anterior",
    };
  }
  return { label: "Igual", color: "text.secondary", Icon: null };
}

// No todos los navegadores tienen Web Share (sobre todo de
// escritorio) — mostramos el botón "Compartir" solo si existe.
const canShare =
  typeof navigator !== "undefined" && typeof navigator.share === "function";

async function shareText(text: string, title: string) {
  try {
    await navigator.share({ title, text });
  } catch {
    // El usuario cerró la hoja de compartir sin elegir nada, o el
    // navegador la rechazó — no es un error que haya que mostrar.
  }
}

export default function ResultsScreen({ goTo }: ScreenProps) {
  const { run } = useTimerStore();
  const [toastOpen, setToastOpen] = useState(false);

  const handleCopy = async (text: string) => {
    await copyToClipboard(text);
    setToastOpen(true);
  };

  if (!run) {
    return (
      <Box sx={{ py: 4, textAlign: "center" }}>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          Todavía no arrancó ninguna carrera.
        </Typography>
        <Button variant="contained" onClick={() => goTo("config")}>
          Ir a Configuración
        </Button>
      </Box>
    );
  }

  const lanes = run.lanes;

  return (
    <Box>
      <Typography variant="h5" sx={{ my: 1.5 }}>
        Resultados
      </Typography>

      {lanes.map((lane, i) => {
        const total = lane.sp.length ? lane.sp[lane.sp.length - 1].a : 0;

        return (
          <Paper key={i} sx={{ p: 1.5, mb: 1.5, borderRadius: 3 }}>
            <Typography variant="h6" sx={{ color: "warning.main", mb: 1 }}>
              {lane.team} · {laneMeters(lane)} m · Total {formatElapsed(total)}
            </Typography>

            {lane.sw.map((name, j) => {
              const rows = swimmerRows(lane, j);
              if (rows.length === 0) return null;
              const sumMs = rows.reduce((acc, row) => acc + row.partial, 0);
              const sumMeters = rows.reduce((acc, row) => acc + row.meters, 0);
              const best = bestPartialsByMeters(rows);

              return (
                <Box key={j} sx={{ mb: 1.5 }}>
                  <Typography>
                    <b>{name}</b>{" "}
                    <Typography
                      component="span"
                      color="text.secondary"
                      variant="body2"
                    >
                      ({sumMeters} m · {formatElapsed(sumMs)})
                    </Typography>
                  </Typography>
                  <Box
                    sx={{
                      fontFamily: "ui-monospace, Menlo, monospace",
                      fontSize: 15,
                    }}
                  >
                    {rows.map((row) => {
                      const diff = diffDisplay(row.diffMs);
                      const isBest = isBestRow(row, best);
                      return (
                        <Box
                          key={row.index}
                          sx={{
                            display: "grid",
                            gridTemplateColumns: "28px 1fr 2fr",
                            gap: { xs: 0.4, sm: 0.75 },
                            py: 0.35,
                            alignItems: "center",
                            fontSize: { xs: 13, sm: 15 },
                            "@media (max-width: 400px)": {
                              gridTemplateColumns: "22px 0.85fr 2.1fr",
                              gap: 0.25,
                              fontSize: 12,
                            },
                          }}
                        >
                          <b>{row.index + 1}</b>
                          <span>{formatElapsed(row.cumulative)}</span>
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              flexWrap: "wrap",
                              columnGap: 0.5,
                            }}
                          >
                            <Box
                              sx={{
                                display: "flex",
                                alignItems: "center",
                                gap: 0.25,
                                flexShrink: 0,
                              }}
                            >
                              <span>{formatElapsed(row.partial)}</span>
                              <Box
                                component="span"
                                sx={{
                                  color: "text.secondary",
                                  fontSize: { xs: 10.5, sm: 12 },
                                }}
                              >
                                {row.meters}m
                              </Box>
                              <StarIcon
                                titleAccess={
                                  isBest
                                    ? "Mejor tiempo de este nadador en su distancia"
                                    : undefined
                                }
                                sx={{
                                  fontSize: { xs: 13, sm: 15 },
                                  color: "warning.main",
                                  // Siempre ocupa el espacio, visible solo
                                  // si es el mejor tiempo: así lo que sigue
                                  // arranca siempre en la misma posición.
                                  visibility: isBest ? "visible" : "hidden",
                                }}
                              />
                            </Box>
                            <Box
                              sx={{
                                display: "flex",
                                alignItems: "center",
                                gap: 0.25,
                                color: diff.color,
                                fontFamily: "system-ui, sans-serif",
                                fontSize: { xs: 11, sm: 12 },
                                whiteSpace: "nowrap",
                              }}
                            >
                              {diff.Icon && (
                                <diff.Icon
                                  titleAccess={diff.hint}
                                  sx={{ fontSize: { xs: 13, sm: 14 } }}
                                />
                              )}
                              {diff.label}
                            </Box>
                          </Box>
                        </Box>
                      );
                    })}
                  </Box>
                </Box>
              );
            })}

            <Stack direction="row" spacing={1}>
              <Button
                variant="contained"
                fullWidth
                onClick={() => handleCopy(laneToText(lane, false))}
              >
                Copiar
              </Button>
              {canShare && (
                <Button
                  variant="outlined"
                  startIcon={<ShareIcon />}
                  onClick={() =>
                    shareText(
                      laneToText(lane, false),
                      `${lane.team} — resultados`,
                    )
                  }
                  sx={{
                    "@media (max-width: 430px)": {
                      minWidth: 0,
                      px: 1.25,
                      "& .MuiButton-startIcon": { margin: 0 },
                    },
                  }}
                >
                  <Box
                    component="span"
                    sx={{ "@media (max-width: 430px)": { display: "none" } }}
                  >
                    Compartir
                  </Box>
                </Button>
              )}
            </Stack>
          </Paper>
        );
      })}

      <Stack spacing={1}>
        <Stack direction="row" spacing={1}>
          <Button
            variant="contained"
            color="primary"
            fullWidth
            onClick={() =>
              handleCopy(
                lanes.map((lane) => laneToText(lane, true)).join("\n\n"),
              )
            }
          >
            Copiar todo
          </Button>
          {canShare && (
            <Button
              variant="outlined"
              startIcon={<ShareIcon />}
              onClick={() =>
                shareText(
                  lanes.map((lane) => laneToText(lane, true)).join("\n\n"),
                  "Resultados — Crono Natación",
                )
              }
              sx={{
                "@media (max-width: 430px)": {
                  minWidth: 0,
                  px: 1.25,
                  "& .MuiButton-startIcon": { margin: 0 },
                },
              }}
            >
              <Box
                component="span"
                sx={{ "@media (max-width: 430px)": { display: "none" } }}
              >
                Compartir todo
              </Box>
            </Button>
          )}
        </Stack>
        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            fullWidth
            onClick={() => downloadCsv(lanes)}
          >
            Exportar CSV
          </Button>
          <Button
            variant="outlined"
            fullWidth
            onClick={() => exportResultsPdf(lanes)}
          >
            Exportar PDF
          </Button>
        </Stack>
      </Stack>

      <Divider sx={{ my: 2, borderColor: "divider" }} />

      <Button variant="text" fullWidth onClick={() => goTo("run")}>
        ← Volver
      </Button>

      <Snackbar
        open={toastOpen}
        autoHideDuration={1400}
        onClose={() => setToastOpen(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        message="Copiado"
      />
    </Box>
  );
}
