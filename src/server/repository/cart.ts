import "server-only";
import { atomic, type AddStatement } from "./atomic";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { getDb } from "@/server/db";
import {
  cartItems,
  carts,
  orderItems,
  products,
  skus,
} from "@/server/db/schema";
import { ringPieces } from "./rings";
import {
  ensure,
  shopSettings,
  stamp,
  updated,
  type Executor,
} from "./commerce-support";
import { uuid } from "./id";

export async function find(customerId: string) {
  const db = await getDb();
  const [cart] = await db
    .select()
    .from(carts)
    .where(eq(carts.customerId, customerId));
  const items = cart
    ? await db
        .select({ item: cartItems, sku: skus, product: products })
        .from(cartItems)
        .innerJoin(skus, eq(skus.id, cartItems.skuId))
        .innerJoin(products, eq(products.id, skus.productId))
        .where(and(eq(cartItems.cartId, cart.id), isNull(cartItems.deletedAt)))
        .orderBy(asc(cartItems.createdAt))
    : [];
  const settings = shopSettings();
  const subtotal = items.reduce(
    (sum, r) => sum + r.sku.price * r.item.quantity,
    0,
  );
  const shippingFee =
    items.length && subtotal < settings.freeShippingThreshold
      ? settings.shippingFee
      : 0;
  return { items, subtotal, shippingFee, total: subtotal + shippingFee };
}
const validQuantity = (quantity: number) =>
  ensure(
    Number.isInteger(quantity) && quantity >= 0 && quantity <= 99,
    "수량을 확인해주세요.",
  );
/** 손님의 장바구니. 없으면 같은 묶음 안에서 만든다. */
async function openCart(tx: Executor, add: AddStatement, customerId: string) {
  const [saved] = await tx
    .select()
    .from(carts)
    .where(eq(carts.customerId, customerId));
  if (saved) return saved;
  const cart = { id: uuid(), customerId, ...stamp() };
  add(tx.insert(carts).values(cart));
  return cart;
}
type Line = { sku: typeof skus.$inferSelect; name: string };
/**
 * 한 묶음의 줄을 같은 수량으로 맞춘다. 낱개는 한 줄, 고리는 걸린 것 모두다.
 * 같은 SKU 가 낱개와 여러 고리에 나뉘어 있어도 재고는 하나라 모두 더해서 본다.
 */
async function saveLines(
  tx: Executor,
  add: AddStatement,
  cartId: string,
  lines: Line[],
  quantity: number,
  ring: string,
) {
  const saved = await tx
    .select()
    .from(cartItems)
    .where(eq(cartItems.cartId, cartId));
  const live = saved.filter((line) => !line.deletedAt);
  let added = 0;
  for (const { sku, name } of lines) {
    const others = live
      .filter((line) => line.skuId === sku.id && line.ring !== ring)
      .reduce((sum, line) => sum + line.quantity, 0);
    const available = sku.onHand - sku.reserved;
    ensure(
      available >= quantity + others,
      available > others
        ? `${name}은(는) 장바구니에 모두 ${available}개까지 담을 수 있어요.`
        : `${name}의 재고가 부족해요.`,
    );
    const old = saved.find(
      (line) => line.skuId === sku.id && line.ring === ring,
    );
    if (!old || old.deletedAt) added += 1;
    add(
      old
        ? tx
            .update(cartItems)
            .set({ quantity, deletedAt: null, ...updated() })
            .where(eq(cartItems.id, old.id))
        : tx.insert(cartItems).values({
            id: uuid(),
            cartId,
            skuId: sku.id,
            quantity,
            ring,
            ...stamp(),
          }),
    );
  }
  ensure(
    live.length + added <= 50,
    "장바구니에는 최대 50개 SKU를 담을 수 있습니다.",
  );
}
export async function setQuantity(
  customerId: string,
  skuId: string,
  quantity: number,
) {
  validQuantity(quantity);
  await atomic(async (tx, add) => {
    const cart = await openCart(tx, add, customerId);
    if (!quantity) {
      add(
        tx
          .update(cartItems)
          .set({ deletedAt: new Date(), ...updated() })
          .where(
            and(
              eq(cartItems.cartId, cart.id),
              eq(cartItems.skuId, skuId),
              eq(cartItems.ring, ""),
            ),
          ),
      );
      return;
    }
    const [row] = await tx
      .select({ sku: skus, product: products })
      .from(skus)
      .innerJoin(products, eq(products.id, skus.productId))
      .where(
        and(
          eq(skus.id, skuId),
          isNull(skus.deletedAt),
          eq(skus.active, true),
          eq(products.status, "active"),
          isNull(products.deletedAt),
        ),
      );
    ensure(row, "구매 가능한 상품과 재고를 확인해주세요.");
    await saveLines(
      tx,
      add,
      cart.id,
      [{ sku: row.sku, name: row.product.name }],
      quantity,
      "",
    );
  });
}
/** 완성한 고리를 한 묶음으로 담는다. 걸린 것 가운데 하나라도 담을 수 없으면 아무것도 담지 않는다. */
export async function setRing(
  customerId: string,
  key: string,
  quantity: number,
) {
  validQuantity(quantity);
  await atomic(async (tx, add) => {
    const cart = await openCart(tx, add, customerId);
    if (!quantity) {
      add(
        tx
          .update(cartItems)
          .set({ deletedAt: new Date(), ...updated() })
          .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.ring, key))),
      );
      return;
    }
    const pieces = await ringPieces(tx, key);
    await saveLines(
      tx,
      add,
      cart.id,
      pieces.map(({ sku, product }) => ({ sku, name: product.name })),
      quantity,
      key,
    );
  });
}
/**
 * Takes the lines of a paid order out of the customer's cart. Stage it in the batch that
 * approves the payment, so a failed or abandoned payment leaves the cart as it was.
 * Only the ordered quantity leaves: what the customer added while paying stays.
 */
export async function removeOrdered(
  tx: Executor,
  add: AddStatement,
  order: { id: string; customerId: string },
) {
  const [cart] = await tx
    .select()
    .from(carts)
    .where(eq(carts.customerId, order.customerId));
  if (!cart) return;
  const ordered = await tx
    .select({
      skuId: orderItems.skuId,
      ring: orderItems.ring,
      quantity: orderItems.quantity,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));
  if (!ordered.length) return;
  const lines = await tx
    .select()
    .from(cartItems)
    .where(
      and(
        eq(cartItems.cartId, cart.id),
        isNull(cartItems.deletedAt),
        inArray(
          cartItems.skuId,
          ordered.map((item) => item.skuId),
        ),
      ),
    );
  for (const line of lines) {
    const bought = ordered
      .filter((item) => item.skuId === line.skuId && item.ring === line.ring)
      .reduce((sum, item) => sum + item.quantity, 0);
    if (!bought) continue;
    const left = line.quantity - bought;
    add(
      tx
        .update(cartItems)
        .set(
          left > 0
            ? { quantity: left, ...updated() }
            : { deletedAt: new Date(), ...updated() },
        )
        .where(eq(cartItems.id, line.id)),
    );
  }
}
