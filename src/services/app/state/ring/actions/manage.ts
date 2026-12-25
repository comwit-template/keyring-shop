import { action } from "@comwit/state";
import { read, write } from "@/lib/browser-store";
import { parseRing, ringKey, type RingPick } from "@/lib/ring";
import { ring } from "../model";
import type { RingActions } from "../types";

const MINE = "shop:my-ring";

export const manageActions = action<RingActions>(({ state }) => {
  class RingActions {
    private model = state(ring);
    restore() {
      if (this.model.restored) return;
      this.model.restored = true;
      const saved = read<string>(MINE, "");
      if (saved) this.model.mine = parseRing(saved);
    }
    set(pick: RingPick) {
      this.model.restored = true;
      this.model.mine = pick;
      write(MINE, ringKey(pick));
    }
  }
  return new RingActions();
});
