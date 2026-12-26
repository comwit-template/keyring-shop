"use client";
import Link from "next/link";
import { X } from "lucide-react";
import { formatMoney } from "@/lib/commerce";
import { useHydrated } from "@/lib/use-hydrated";
import { useCart } from "@/services/app/state/cart";
import { useUser } from "@/services/app/state/user";
import { parseRing, ringHref, splitRings } from "@/lib/ring";
import { shopInfo } from "@/lib/shop-info";
import { commerceText, storefrontText as text } from "@/lib/ui-text";
import { LineThumb } from "@/services/app/_components/line-thumb";
import { RingThumb, useRingViews } from "@/services/app/_components/ring-line";
import { Stepper } from "@/services/app/_components/stepper";
import { AppScreen } from "@/lib/components/ui/app-screen";
import { Button } from "@/lib/components/ui/button";
import { Alert } from "@/lib/components/ui/alert";

export default function Cart() {
  const me = useUser((s) => s.me.data);
  return (
    <AppScreen>
      <main className="shop-section sk-narrow">
        <h1 className="shop-page-title">장바구니</h1>
        {me ? (
          <CartItems userId={me.id} />
        ) : (
          <div className="shop-empty">
            <p>로그인하면 담아 둔 상품을 볼 수 있어요.</p>
            <Button size="lg" asChild>
              <Link href="/login">로그인</Link>
            </Button>
          </div>
        )}
      </main>
    </AppScreen>
  );
}

function CartItems({ userId }: { userId: string }) {
  const state = useCart((s) => ({
    cart: s.cart.load(userId),
    error: s.error,
    busy: s.isSaving,
    actions: s.actions,
  }));
  const { products } = useRingViews();
  const hydrated = useHydrated();
  const cart = state.cart.data;
  if (state.cart.isError)
    return (
      <Alert tone="destructive">
        장바구니를 불러오지 못했습니다.
        <Button onClick={() => void state.actions.refresh()}>다시 시도</Button>
      </Alert>
    );
  if (!cart || !hydrated) return <p role="status">장바구니를 불러오는 중…</p>;
  if (cart.items.length === 0)
    return (
      <div className="shop-empty">
        <p>장바구니가 비어 있습니다.</p>
        <div>
          <Button size="lg" asChild>
            <Link href="/ring">{text.pages.ring}</Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/products">상품 둘러보기</Link>
          </Button>
        </div>
      </div>
    );
  const { rings, loose } = splitRings(cart.items);
  const engraved = rings.some(({ key }) => parseRing(key).mark);
  return (
    <div className="sk-cart">
      <div>
        {state.error && <Alert tone="destructive">{state.error}</Alert>}
        <ul className="shop-cart-list">
          {rings.map(({ key, lines, quantity, unitPrice }) => {
            const { mark } = parseRing(key);
            const name = "맞춤 키링";
            return (
              <li key={key}>
                <Link
                  href={ringHref(parseRing(key))}
                  aria-label={`${name} 고치기`}
                >
                  <RingThumb ringKey={key} products={products} />
                </Link>
                <div>
                  <h2>
                    <Link href={ringHref(parseRing(key))}>{name}</Link>
                  </h2>
                  <ul className="sk-ring-lines">
                    {lines.map((line) => (
                      <li key={line.skuId}>
                        {line.name}
                        {line.optionLabel !== commerceText.defaultOption &&
                          ` ${line.optionLabel}`}
                        {!line.purchasable && <em> 품절 또는 재고 부족</em>}
                      </li>
                    ))}
                    {mark && <li>이니셜 각인 {mark}</li>}
                  </ul>
                  <Stepper
                    label={name}
                    count={quantity}
                    max={Math.min(...lines.map((line) => line.available))}
                    disabled={state.busy}
                    onChange={(count) => void state.actions.setRing(key, count)}
                  />
                </div>
                <strong>{formatMoney(unitPrice * quantity)}</strong>
                <Button
                  variant="plain"
                  size="none"
                  aria-label={`${name} 빼기`}
                  disabled={state.busy}
                  onClick={() => void state.actions.setRing(key, 0)}
                >
                  <X />
                </Button>
              </li>
            );
          })}
          {loose.map((item) => (
            <li key={item.skuId}>
              <Link href={`/products/${item.productId}`} aria-label={item.name}>
                <LineThumb line={item} products={products} />
              </Link>
              <div>
                <h2>
                  <Link href={`/products/${item.productId}`}>{item.name}</Link>
                </h2>
                {item.optionLabel !== commerceText.defaultOption && (
                  <p>{item.optionLabel}</p>
                )}
                {!item.purchasable && (
                  <p className="text-destructive">품절 또는 구매 불가</p>
                )}
                <Stepper
                  label={item.name}
                  count={item.quantity}
                  max={item.available}
                  disabled={state.busy}
                  onChange={(quantity) =>
                    void state.actions.setQuantity(item.skuId, quantity)
                  }
                />
              </div>
              <strong>{formatMoney(item.unitPrice * item.quantity)}</strong>
              <Button
                variant="plain"
                size="none"
                aria-label={`${item.name} 빼기`}
                disabled={state.busy}
                onClick={() => void state.actions.setQuantity(item.skuId, 0)}
              >
                <X />
              </Button>
            </li>
          ))}
        </ul>
      </div>
      <div className="shop-cart-total">
        <dl>
          <div>
            <dt>상품 금액</dt>
            <dd>{formatMoney(cart.subtotal)}</dd>
          </div>
          <div>
            <dt>배송비</dt>
            <dd>{cart.shippingFee ? formatMoney(cart.shippingFee) : "무료"}</dd>
          </div>
          <div>
            <dt>총 주문 금액</dt>
            <dd>{cart.totalLabel}</dd>
          </div>
        </dl>
        {state.busy || cart.items.some((item) => !item.purchasable) ? (
          <Button size="lg" disabled>
            주문서 보기
          </Button>
        ) : (
          <Button size="lg" asChild>
            <Link href="/checkout">주문서 보기</Link>
          </Button>
        )}
        <p className="sk-note">
          {shopInfo.exchange} {engraved && shopInfo.engraved}
        </p>
      </div>
    </div>
  );
}
