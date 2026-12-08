import { create } from "zustand";

import { todayISO } from "../domain/dates";

export type TrendRange = 7 | 30 | 90;
export type ReviewMode = "trend" | "year";

type ReviewState = {
  mode: ReviewMode;
  range: TrendRange;
  year: number;
  selectedDate: string;
  yearScrollX: number;
  showTrend: () => void;
  setMode: (mode: ReviewMode) => void;
  setRange: (range: TrendRange) => void;
  setYear: (year: number) => void;
  setSelectedDate: (selectedDate: string) => void;
  setYearScrollX: (yearScrollX: number) => void;
};

const today = todayISO();

export const useReview = create<ReviewState>((set) => ({
  mode: "trend",
  range: 30,
  year: Number(today.slice(0, 4)),
  selectedDate: today,
  yearScrollX: 0,
  showTrend: () => set({ mode: "trend" }),
  setMode: (mode) => set({ mode }),
  setRange: (range) => set({ range }),
  setYear: (year) => set({ year }),
  setSelectedDate: (selectedDate) => set({ selectedDate }),
  setYearScrollX: (yearScrollX) => set({ yearScrollX }),
}));
