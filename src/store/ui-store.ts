"use client";

import { create } from "zustand";

/** Transient UI state (not persisted): which global dialog is open. */
type GlobalDialog = { kind: "import"; folder?: string; encrypt?: boolean } | { kind: "new-folder" } | { kind: "pair"; nearbyId?: string } | { kind: "share"; fileId?: string } | null;

interface UIState {
  dialog: GlobalDialog;
  open: (d: Exclude<GlobalDialog, null>) => void;
  close: () => void;
}

export const useUI = create<UIState>()((set) => ({
  dialog: null,
  open: (dialog) => set({ dialog }),
  close: () => set({ dialog: null }),
}));
