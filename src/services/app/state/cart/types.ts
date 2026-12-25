import type { Query } from "@comwit/state";
import type { CartView } from "@/lib/commerce";
export type * from "@/lib/commerce";
export type CartState = {
  cart: Query<CartView | null, string>;
  isSaving: boolean;
  error: string | null;
};
export type CartActions = {
  add(skuId: string, quantity: number): Promise<boolean>;
  /** 완성한 고리(`ringKey`)를 하나 더 담는다. 못 담으면 false 이고 이유는 `error` 에 있다. */
  addRing(key: string): Promise<boolean>;
  setRing(key: string, quantity: number): Promise<void>;
  setQuantity(skuId: string, quantity: number): Promise<void>;
  refresh(): Promise<void>;
};
