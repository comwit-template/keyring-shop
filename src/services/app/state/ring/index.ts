"use client";
export * from "./types";
import { create } from "@comwit/state";
import { ring } from "./model";
import { manageActions } from "./actions/manage";
import type { RingActions, RingState } from "./types";
export const useRing = create<RingState, RingActions>(ring, {
  actions: [manageActions],
});
