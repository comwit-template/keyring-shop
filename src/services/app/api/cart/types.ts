import type * as Types from "@/lib/commerce";
import type { PageRequest, Pageable } from "@/server/repository/types";
export type * from "@/lib/commerce";
export interface CartAPI {
  find(): Promise<Types.CartView>;
  /** 낱개로 담은 상품의 수량. */
  setQuantity(skuId: string, quantity: number): Promise<void>;
  /** 완성한 고리(`ringKey`)의 수량. 걸린 것을 한 묶음으로 담고 뺀다. */
  setRing(key: string, quantity: number): Promise<void>;
}
