import axios from "axios";
import { useEffect, useState } from "react";
import { DEFAULT_SHOP_HOURS_CONFIG } from "utils/shopHours";

const apiBase = process.env.REACT_APP_VERCEL_DOMAIN;

let current = null;
let inflight = null;
const listeners = new Set();

function publish(next) {
  current = next;
  listeners.forEach((listener) => listener(next));
}

export function loadShopHoursSettings() {
  if (!inflight) {
    inflight = axios
      .get(`${apiBase}/api/shop-hours/public`)
      .then((res) => publish(res.data))
      .catch(() => {
        if (!current) publish(DEFAULT_SHOP_HOURS_CONFIG);
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export async function saveShopHoursSettings(patch) {
  const res = await axios.patch(`${apiBase}/api/shop-hours`, patch, { withCredentials: true });
  const payload = {
    weekly: res.data.weekly,
    dateOverrides: res.data.dateOverrides,
    scheduleNote: res.data.scheduleNote,
  };
  publish(payload);
  return res.data;
}

export async function loadShopHoursAdmin() {
  const res = await axios.get(`${apiBase}/api/shop-hours`, { withCredentials: true });
  return res.data;
}

export function useShopHoursConfig() {
  const [value, setValue] = useState(current || DEFAULT_SHOP_HOURS_CONFIG);
  useEffect(() => {
    listeners.add(setValue);
    if (current) setValue(current);
    else loadShopHoursSettings().catch(() => {});
    return () => listeners.delete(setValue);
  }, []);
  return value;
}