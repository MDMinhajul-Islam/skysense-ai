"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Location } from "./types";

export const defaultLocation: Location = {
  name: "Dhaka",
  country: "Bangladesh",
  country_code: "BD",
  latitude: 23.8103,
  longitude: 90.4125,
  timezone: "Asia/Dhaka",
};

type AppState = {
  location: Location;
  unit: "metric" | "imperial";
  sidebarCollapsed: boolean;
  setLocation: (location: Location) => void;
  setUnit: (unit: "metric" | "imperial") => void;
  toggleSidebar: () => void;
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      location: defaultLocation,
      unit: "metric",
      sidebarCollapsed: false,
      setLocation: (location) => set({ location }),
      setUnit: (unit) => set({ unit }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
    }),
    { name: "skysense-preferences" },
  ),
);

