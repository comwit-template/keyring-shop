"use client";
import { formatMoney, type CartView } from "@/lib/commerce";
import { parseRing, splitRings } from "@/lib/ring";
import { shopInfo } from "@/lib/shop-info";
import { commerceText } from "@/lib/ui-text";
import { LineThumb } from "@/services/app/_components/line-thumb";
import { RingThumb, useRingViews } from "@/services/app/_components/ring-line";

/** 새긴 글자가 있는 주문인지. 있으면 돌려받지 않는다는 기준을 확인한 다음에 주문한다. */
export const hasEngraving = (items: CartView["items"]) =>
  items.some(({ ring }) => ring && parseRing(ring).mark);

/** 주문서의 상품과 배송비. 실제 주문서와 견본 주문서가 함께 쓴다. */
export function OrderLines({
  items,
  shippingFee,
}: Pick<CartView, "items" | "shippingFee">) {
  const { products } = useRingViews();
  const { rings, loose } = splitRings(items);
  return (
    <>
      {rings.map(({ key, lines, quantity, unitPrice }) => {
        const { mark } = parseRing(key);
        return (
          <div key={key} className="sk-order-line">
            <RingThumb ringKey={key} products={products} />
            <span className="flex-1">
              맞춤 키링 × {quantity}
              <small className="block text-muted-foreground">
                {lines
                  .map(({ name, optionLabel }) =>
                    optionLabel && optionLabel !== commerceText.defaultOption
                      ? `${name}(${optionLabel})`
                      : name,
                  )
                  .join(", ")}
                {mark && ` · 이니셜 각인 ${mark}`}
              </small>
            </span>
            <b>{formatMoney(unitPrice * quantity)}</b>
          </div>
        );
      })}
      {loose.map((line) => (
        <div key={line.skuId} className="sk-order-line">
          <LineThumb line={line} products={products} />
          <span className="flex-1">
            {line.name}
            <small className="block text-muted-foreground">
              {line.optionLabel !== commerceText.defaultOption &&
                `${line.optionLabel} `}
              × {line.quantity}
            </small>
          </span>
          <b>{formatMoney(line.unitPrice * line.quantity)}</b>
        </div>
      ))}
      <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
        배송비<b>{shippingFee ? formatMoney(shippingFee) : "무료"}</b>
      </div>
      {shopInfo.exchange && (
        <p className="sk-exchange">
          <b>교환·반품</b>
          {shopInfo.exchange} {hasEngraving(items) && shopInfo.engraved}
        </p>
      )}
    </>
  );
}
