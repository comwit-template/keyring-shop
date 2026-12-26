"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  formatMoney,
  formatPriceFrom,
  type ProductView,
  type SkuView,
} from "@/lib/commerce";
import { Alert } from "@/lib/components/ui/alert";
import { Button } from "@/lib/components/ui/button";
import { buyableSku, isOpen } from "@/lib/ring";
import { shopInfo } from "@/lib/shop-info";
import { Stepper } from "@/services/app/_components/stepper";
import { useCart } from "@/services/app/state/cart";
import { useUser } from "@/services/app/state/user";
import { HangButton } from "./hang-button";

/** 고른 옵션과 담기. 휴대폰에서는 옵션이 본문에, 담기가 화면 아래 막대에 놓여 둘로 나눠 돌려준다. */
export function usePurchase({
  product,
  sku,
  mobile,
  onSelect,
}: {
  product: ProductView;
  sku: SkuView | undefined;
  mobile: boolean;
  onSelect(sku: SkuView): void;
}) {
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState("");
  const cart = useCart((s) => ({
    busy: s.isSaving,
    error: s.error,
    actions: s.actions,
  }));
  const me = useUser((s) => s.me.data);
  const canBuy = Boolean(buyableSku(product));
  const { hang } = product.detail;
  const blocked =
    !sku || !isOpen(sku) || cart.busy || quantity > Math.min(99, sku.available);
  async function submit(buy: boolean) {
    if (!sku || blocked) return;
    if (await cart.actions.add(sku.id, quantity)) {
      setAdded(sku.id);
      if (buy) router.push("/cart");
    }
  }
  const buttons = !canBuy ? (
    <Button size="lg" disabled>
      품절
    </Button>
  ) : (
    <>
      {!me ? (
        <Button size="lg" variant={hang ? "outline" : "default"} asChild>
          <Link href="/login">
            {hang ? "로그인하고 담기" : "로그인하고 구매하기"}
          </Link>
        </Button>
      ) : (
        <Button
          size="lg"
          variant="outline"
          disabled={blocked}
          onClick={() => void submit(false)}
        >
          {hang ? "낱개로 담기" : "장바구니"}
        </Button>
      )}
      {hang && sku ? (
        <HangButton product={product} sku={sku} />
      ) : (
        me && (
          <Button
            size="lg"
            disabled={blocked}
            onClick={() => void submit(true)}
          >
            담고 장바구니 보기
          </Button>
        )
      )}
    </>
  );
  return {
    options: (
      <div className="shop-options">
        {product.skus.length > 1 && (
          <fieldset disabled={cart.busy}>
            <legend>{product.skus[0]?.options[0]?.name ?? "옵션"}</legend>
            <div className="sk-choices">
              {product.skus.map((item) => {
                const color = product.detail.swatches.find(({ value }) =>
                  item.options.some((option) => option.value === value),
                )?.color;
                return (
                  <Button
                    key={item.id}
                    variant="plain"
                    size="none"
                    aria-pressed={sku?.id === item.id}
                    disabled={!isOpen(item)}
                    onClick={() => {
                      onSelect(item);
                      setQuantity(1);
                    }}
                  >
                    {color && <i style={{ background: color }} />}
                    <span>{item.optionLabel || item.code}</span>
                    {!isOpen(item) ? (
                      <small>품절</small>
                    ) : (
                      item.price !== sku?.price && (
                        <small>{item.priceLabel}</small>
                      )
                    )}
                  </Button>
                );
              })}
            </div>
          </fieldset>
        )}
        {canBuy && (
          <div className="sk-total">
            <Stepper
              label={product.name}
              count={quantity}
              max={sku?.available ?? 1}
              disabled={!sku || cart.busy}
              onChange={setQuantity}
            />
            <strong>{formatMoney((sku?.price ?? 0) * quantity)}</strong>
          </div>
        )}
        {cart.error && <Alert tone="destructive">{cart.error}</Alert>}
        {!mobile && <div className="shop-purchase-actions">{buttons}</div>}
        {added && added === sku?.id && (
          <p role="status" className="sk-added">
            장바구니에 담았어요. <Link href="/cart">장바구니 보기</Link>
          </p>
        )}
        <div className="sk-before">
          {shopInfo.delivery && <p>배송 · {shopInfo.delivery}</p>}
          {shopInfo.exchange && <p>교환·반품 · {shopInfo.exchange}</p>}
          {hang?.kind === "tag" && shopInfo.engraved && (
            <p>{shopInfo.engraved}</p>
          )}
        </div>
      </div>
    ),
    bar: mobile && (
      <div className="shop-buy-bar">
        {!hang && (
          <span>{formatPriceFrom(product.skus.map((s) => s.price))}</span>
        )}
        {buttons}
      </div>
    ),
  };
}
