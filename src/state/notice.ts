import { create } from "zustand";

type NoticeState = {
  message: string | null;
  show: (message: string) => void;
  clear: () => void;
};

export const useNotice = create<NoticeState>((set) => ({
  message: null,
  show: (message) => set({ message }),
  clear: () => set({ message: null }),
}));
