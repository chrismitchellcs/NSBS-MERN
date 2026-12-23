import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { loadShopHoursAdmin, saveShopHoursSettings } from "api/shopHoursSettings";
import { useEffect, useState } from "react";
import { NAV_BAR_BG } from "utils/brandColors";
import { DEFAULT_SHOP_HOURS_CONFIG, shopHoursSummary, shopStatus } from "utils/shopHours";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const emptyOverride = () => ({
  date: "",
  closed: false,
  open: "10:00 AM",
  close: "4:00 PM",
  note: "",
});

export default function AdminShopHours() {
  const [weekly, setWeekly] = useState(DEFAULT_SHOP_HOURS_CONFIG.weekly);
  const [dateOverrides, setDateOverrides] = useState([]);
  const [scheduleNote, setScheduleNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await loadShopHoursAdmin();
        if (cancelled) return;
        setWeekly(data.weekly || DEFAULT_SHOP_HOURS_CONFIG.weekly);
        setDateOverrides(data.dateOverrides || []);
        setScheduleNote(data.scheduleNote || "");
      } catch {
        if (!cancelled) setError("Could not load shop hours.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const previewConfig = { weekly, dateOverrides, scheduleNote };

  const updateDay = (index, patch) => {
    setWeekly((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await saveShopHoursSettings({ weekly, dateOverrides, scheduleNote });
      setMessage("Saved. The storefront will pick this up on the next page load.");
    } catch {
      setError("Could not save. Check you're still logged in and try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Typography color="text.secondary" sx={{ py: 4 }}>
        Loading shop hours…
      </Typography>
    );
  }

  return (
    <Stack spacing={3} sx={{ maxWidth: 900, pb: 6 }}>
      <Box>
        <Typography variant="h5" fontWeight={800} sx={{ color: NAV_BAR_BG }}>
          Shop hours & holidays
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Seasonal weekly hours stay until you change them. Special dates only apply on that day and disappear after it passes.
        </Typography>
      </Box>

      {error ? <Alert severity="error">{error}</Alert> : null}
      {message ? <Alert severity="success">{message}</Alert> : null}

      <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
        <Typography fontWeight={700} sx={{ mb: 1 }}>
          Preview
        </Typography>
        <Typography variant="body2">{shopHoursSummary(previewConfig)}</Typography>
        <Typography variant="body2" sx={{ mt: 0.5, fontWeight: 600 }}>
          {shopStatus(new Date(), previewConfig).label}
        </Typography>
      </Paper>

      <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
        <Typography fontWeight={700} sx={{ mb: 2 }}>
          Seasonal weekly schedule
        </Typography>
        <TextField
          fullWidth
          size="small"
          label="Note shown on Contact page"
          value={scheduleNote}
          onChange={(e) => setScheduleNote(e.target.value)}
          inputProps={{ maxLength: 200 }}
          sx={{ mb: 2 }}
        />
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Day</TableCell>
              <TableCell>Closed</TableCell>
              <TableCell>Open</TableCell>
              <TableCell>Close</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {WEEKDAYS.map((dayName) => {
              const index = weekly.findIndex((r) => r.day === dayName);
              const row = weekly[index] || { day: dayName, open: "", close: "", closed: false };
              return (
                <TableRow key={dayName}>
                  <TableCell sx={{ fontWeight: 600 }}>{dayName}</TableCell>
                  <TableCell>
                    <Checkbox
                      checked={Boolean(row.closed)}
                      onChange={(e) =>
                        updateDay(index, {
                          closed: e.target.checked,
                          open: e.target.checked ? "" : row.open || "11:00 AM",
                          close: e.target.checked ? "" : row.close || "7:00 PM",
                        })
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      size="small"
                      placeholder="11:00 AM"
                      value={row.open || ""}
                      disabled={row.closed}
                      onChange={(e) => updateDay(index, { open: e.target.value })}
                      sx={{ width: 130 }}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      size="small"
                      placeholder="7:00 PM"
                      value={row.close || ""}
                      disabled={row.closed}
                      onChange={(e) => updateDay(index, { close: e.target.value })}
                      sx={{ width: 130 }}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Paper>

      <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
          <Typography fontWeight={700}>Special dates</Typography>
          <Button startIcon={<AddIcon />} size="small" onClick={() => setDateOverrides((list) => [...list, emptyOverride()])}>
            Add date
          </Button>
        </Stack>
        <Stack spacing={2}>
          {dateOverrides.map((row, i) => (
            <Stack
              key={`${row.date}-${i}`}
              direction={{ xs: "column", sm: "row" }}
              spacing={1}
              alignItems={{ sm: "center" }}
              sx={{ p: 1.5, borderRadius: 2, bgcolor: "rgba(0,0,0,0.02)" }}
            >
              <TextField
                size="small"
                label="Date"
                type="date"
                value={row.date}
                onChange={(e) =>
                  setDateOverrides((list) => list.map((r, j) => (j === i ? { ...r, date: e.target.value } : r)))
                }
                InputLabelProps={{ shrink: true }}
                sx={{ width: 160 }}
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={Boolean(row.closed)}
                    onChange={(e) =>
                      setDateOverrides((list) =>
                        list.map((r, j) => (j === i ? { ...r, closed: e.target.checked } : r))
                      )
                    }
                  />
                }
                label="Closed"
              />
              <TextField
                size="small"
                label="Open"
                value={row.open || ""}
                disabled={row.closed}
                onChange={(e) =>
                  setDateOverrides((list) => list.map((r, j) => (j === i ? { ...r, open: e.target.value } : r)))
                }
                sx={{ width: 120 }}
              />
              <TextField
                size="small"
                label="Close"
                value={row.close || ""}
                disabled={row.closed}
                onChange={(e) =>
                  setDateOverrides((list) => list.map((r, j) => (j === i ? { ...r, close: e.target.value } : r)))
                }
                sx={{ width: 120 }}
              />
              <TextField
                size="small"
                label="Note"
                value={row.note || ""}
                onChange={(e) =>
                  setDateOverrides((list) => list.map((r, j) => (j === i ? { ...r, note: e.target.value } : r)))
                }
                sx={{ flex: 1, minWidth: 120 }}
              />
              <IconButton
                aria-label="Remove special date"
                onClick={() => setDateOverrides((list) => list.filter((_, j) => j !== i))}
              >
                <DeleteOutlineIcon />
              </IconButton>
            </Stack>
          ))}
          {!dateOverrides.length ? (
            <Typography variant="body2" color="text.secondary">
              No special dates. Past dates are hidden on the public site automatically.
            </Typography>
          ) : null}
        </Stack>
      </Paper>

      <Button
        variant="contained"
        disableElevation
        disabled={saving}
        onClick={save}
        sx={{ alignSelf: "flex-start", bgcolor: NAV_BAR_BG, "&:hover": { bgcolor: "#1e332b" } }}
      >
        {saving ? "Saving…" : "Save shop hours"}
      </Button>
    </Stack>
  );
}