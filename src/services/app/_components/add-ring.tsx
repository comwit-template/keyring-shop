"use client";
import Link from "next/link";
import { useState } from "react";
import { formatMoney } from "@/lib/commerce";
import { Alert } from "@/lib/components/ui/alert";
import { Button } from "@/lib/components/ui/button";
import {
  formatGrams,
  isEmptyRing,
  ringKey,
  type RingLimits,
  type RingView,
} from "@/lib/ring";
import { storefrontText as text } from "@/lib/ui-text";
import { useCart } from "@/services/app/state/cart";
import { useUser } from "@/services/app/state/user";

/** 고리 하나를 한 묶음으로 담는다. 담은 뒤에는 같은 자리가 장바구니로 가는 길이 된다. */
export function AddRing({
  view,
  label = text.addRing,
}: {
  view: RingView;
  label?: string;
}) {
  const cart = useCart((s) => ({
    busy: s.isSaving,
    error: s.error,
    actions: s.actions,
  }));
  const me = useUser((s) => s.me.data);
  const [added, setAdded] = useState("");
  const [tried, setTried] = useState("");
  const key = ringKey(view.pick);
  const [gone] = view.soldOut;
  return (
    <>
      {!me ? (
        <Button size="lg" asChild>
          <Link href="/login">로그인하고 담기</Link>
        </Button>
      ) : added === key ? (
        <Button size="lg" variant="outline" asChild>
          <Link href="/cart">{text.added}</Link>
        </Button>
      ) : (
        <Button
          size="lg"
          disabled={cart.busy || isEmptyRing(view.pick) || Boolean(gone)}
          onClick={async () => {
            setTried(key);
            if (await cart.actions.addRing(key)) setAdded(key);
          }}
        >
          {gone ? `${gone.product.name} 품절` : label}
        </Button>
      )}
      {cart.error && tried === key && (
        <Alert tone="destructive">{cart.error}</Alert>
      )}
    </>
  );
}

/** 모두 몇 개, 몇 g, 얼마인지. */
export function RingSum({
  view,
  limits,
}: {
  view: RingView;
  limits: RingLimits;
}) {
  return (
    <dl className="sk-sum">
      <div>
        <dt>{text.charms}</dt>
        <dd>
          {view.charms.length}/{limits.max}개
        </dd>
      </div>
      <div>
        <dt>무게</dt>
        <dd>{formatGrams(view.grams)}</dd>
      </div>
      <div>
        <dt>합계</dt>
        <dd>{formatMoney(view.price)}</dd>
      </div>
    </dl>
  );
}
