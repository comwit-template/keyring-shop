import { formatMoney, type CartView } from "@/lib/commerce";
import { checkRing } from "@/lib/ring";
import { emptyStorefront } from "@/lib/storefront";
import type { MockData } from "./data";

export const ringLimits = (db: MockData) =>
  db.storefront.ring ?? emptyStorefront().ring;

export function cartView(
  db: MockData,
  quantities = db.cart,
  rings = db.rings,
): CartView {
  const items: CartView["items"] = [];
  const add = (
    product: MockData["products"][number],
    sku: MockData["products"][number]["skus"][number],
    quantity: number,
    ring: string,
  ) =>
    items.push({
      skuId: sku.id,
      ring,
      productId: product.id,
      image: product.images[0] ?? null,
      name: product.name,
      optionLabel: sku.optionLabel,
      quantity,
      available: sku.available,
      unitPrice: sku.price,
      priceLabel: sku.priceLabel,
      purchasable:
        product.status === "active" && sku.active && sku.available >= quantity,
    });
  for (const [key, quantity] of Object.entries(rings))
    if (quantity > 0)
      for (const { product, sku } of checkRing(
        db.products,
        key,
        ringLimits(db),
      ))
        add(product, sku, quantity, key);
  for (const product of db.products)
    for (const sku of product.skus) {
      const quantity = quantities[sku.id] ?? 0;
      if (quantity > 0) add(product, sku, quantity, "");
    }
  const subtotal = items.reduce(
    (total, item) => total + item.unitPrice * item.quantity,
    0,
  );
  const shippingFee =
    !items.length || subtotal >= db.settings.freeShippingThreshold
      ? 0
      : db.settings.shippingFee;
  return {
    items,
    subtotal,
    shippingFee,
    total: subtotal + shippingFee,
    totalLabel: formatMoney(subtotal + shippingFee),
  };
}
