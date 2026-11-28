import { useState } from "react";
import Collapse from "@mui/material/Collapse";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import UndoIcon from "@mui/icons-material/Undo";
import type { LaneRun } from "../store/types";
import { HALF_LAP_METERS, LAP_METERS } from "../store/types";
import { laneMeters, partialAt } from "../utils/lane";
import { formatElapsed } from "../utils/time";

interface LaneCardProps {
  lane: LaneRun;
  laneNumber: number; // 1-based
  clockRunning: boolean;
  onLap: (meters: number) => void;
  onUndo: () => void;
  onNextSwimmer: () => void;
}

const MONO = "ui-monospace, Menlo, monospace";

export default function LaneCard({
  lane,
  laneNumber,
  clockRunning,
  onLap,
  onUndo,
  onNextSwimmer,
}: LaneCardProps) {
  const [open, setOpen] = useState(false);

  const hasSwimmers = lane.sw.length > 0;
  // Los botones de vuelta solo funcionan con el cronómetro corriendo
  // y si el andarivel tiene al menos un nadador cargado.
  const canLap = clockRunning && hasSwimmers;
  const defaultName = `Andarivel ${laneNumber}`;
  const title =
    lane.team === defaultName ? defaultName.toUpperCase() : lane.team;

  return (
    <Card sx={{ borderRadius: { xs: 1, sm: 3 } }}>
      <CardContent
        sx={{
          p: { xs: 1, sm: 1.5 },
          "&:last-child": { pb: { xs: 1, sm: 1.5 } },
        }}
      >
        <Typography
          variant="subtitle1"
          noWrap
          sx={{
            color: "warning.main",
            fontWeight: 800,
            lineHeight: 1.2,
            mb: 0.75,
          }}
        >
          {title}
        </Typography>

        {hasSwimmers ? (
          // Tocar el nombre pasa al siguiente nadador (cambio manual).
          <ButtonBase
            onClick={onNextSwimmer}
            disabled={lane.sw.length < 2}
            aria-label="Pasar al siguiente nadador"
            sx={{
              display: "block",
              width: "100%",
              textAlign: "left",
              borderRadius: 1,
              p: 0.75,
              mb: 1,
              bgcolor: "action.hover",
            }}
          >
            <Typography
              component="span"
              variant="caption"
              color="text.secondary"
              sx={{ display: "block" }}
            >
              Nadador {lane.cur + 1}/{lane.sw.length}
            </Typography>
            <Typography
              component="span"
              noWrap
              sx={{
                display: "block",
                fontWeight: 800,
                fontSize: { xs: 18, sm: 22 },
                lineHeight: 1.15,
              }}
            >
              {lane.sw[lane.cur]}
            </Typography>
            {lane.stintM > 0 && (
              <Typography
                component="span"
                variant="caption"
                color="text.secondary"
                sx={{ display: "block" }}
              >
                Tirada {lane.stint}/{lane.stintM} m
              </Typography>
            )}
          </ButtonBase>
        ) : (
          <Typography color="text.secondary" variant="body2" sx={{ mb: 1 }}>
            Sin nadadores — cargalos en Ajustes
          </Typography>
        )}

        <Button
          fullWidth
          variant="contained"
          color="warning"
          disabled={!canLap}
          onClick={() => onLap(LAP_METERS)}
          sx={{ minHeight: { xs: 80, sm: 96 }, flexDirection: "column" }}
        >
          <Box
            component="span"
            sx={{
              fontSize: { xs: 22, sm: 28 },
              fontWeight: 800,
              lineHeight: 1.1,
            }}
          >
            +1 Vuelta
          </Box>
          <Box component="span" sx={{ fontSize: 13, fontWeight: 600 }}>
            {LAP_METERS} m
          </Box>
        </Button>

        <Button
          fullWidth
          variant="outlined"
          color="warning"
          disabled={!canLap}
          onClick={() => onLap(HALF_LAP_METERS)}
          sx={{ mt: 1, minHeight: 45 }}
        >
          ½ Vuelta ({HALF_LAP_METERS} m)
        </Button>

        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{ mt: 1 }}
        >
          <IconButton
            aria-label="Deshacer último parcial"
            onClick={onUndo}
            disabled={lane.sp.length === 0}
          >
            <UndoIcon />
          </IconButton>

          <Typography
            component="span"
            sx={{ color: "warning.main", fontWeight: 800, fontSize: 20 }}
          >
            {laneMeters(lane)} m
          </Typography>

          <IconButton
            aria-label={open ? "Ocultar parciales" : "Ver parciales"}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            disabled={lane.sp.length === 0}
          >
            <ExpandMoreIcon
              sx={{
                transform: open ? "rotate(180deg)" : "rotate(0deg)",
                transition: "transform 0.2s",
              }}
            />
          </IconButton>
        </Stack>

        <Collapse in={open} timeout="auto" unmountOnExit>
          <Box
            sx={{
              mt: 0.5,
              maxHeight: 130,
              overflowY: "auto",
              fontFamily: MONO,
              fontSize: { xs: 11, sm: 13 },
            }}
          >
            {lane.sp
              .map((split, k) => ({ split, k }))
              .reverse()
              .map(({ split, k }) => (
                <Box
                  key={k}
                  sx={{
                    display: "grid",
                    gridTemplateColumns: "3ch 1fr 1fr",
                    gap: 0.75,
                    py: 0.4,
                    borderBottom: "1px solid",
                    borderColor: "divider",
                  }}
                >
                  <b>{k + 1}</b>
                  <span>{formatElapsed(split.a)}</span>
                  <span>{formatElapsed(partialAt(lane, k))}</span>
                  <Typography
                    component="small"
                    sx={{
                      gridColumn: "1 / -1",
                      color: "text.secondary",
                      fontFamily: "inherit",
                      fontSize: { xs: 10.5, sm: 12 },
                    }}
                  >
                    {lane.sw[split.s]} · {split.m} m
                  </Typography>
                </Box>
              ))}
          </Box>
        </Collapse>
      </CardContent>
    </Card>
  );
}
