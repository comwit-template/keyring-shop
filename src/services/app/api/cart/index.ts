import { resolveActions } from "@/lib/utils";
export * from "./types";
import { find } from "./actions/find";
import { setQuantity } from "./actions/set-quantity";
import { setRing } from "./actions/set-ring";
export const cart = resolveActions({ find, setQuantity, setRing });
