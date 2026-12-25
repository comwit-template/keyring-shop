import { model } from "@comwit/state";
import { emptyRing } from "@/lib/ring";
import type { RingState } from "./types";
export const ring = model<RingState>({ mine: emptyRing(), restored: false });
