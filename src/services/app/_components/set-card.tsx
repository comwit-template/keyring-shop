"use client";
import Link from "next/link";
import { formatMoney, type ProductView } from "@/lib/commerce";
import { Button } from "@/lib/components/ui/button";
import {
  formatGrams,
  parseRing,
  resolveRing,
  ringHref,
  type RingLimits,
} from "@/lib/ring";
import type { Bag, RingSet } from "@/lib/storefront";
import { AddRing } from "./add-ring";
import { BagView } from "./bag-view";

/** 골라 둔 고리 하나. 가방에 단 모습은 벽의 참 사진으로 그려서, 상품 사진이 바뀌면 함께 바뀐다. */
export function SetCard({
  set,
  products,
  bags,
  limits,
  eager,
}: {
  set: RingSet;
  products: ProductView[];
  bags: Bag[];
  limits: RingLimits;
  eager?: boolean;
}) {
  const view = resolveRing(products, parseRing(set.ring), limits);
  const bag = bags.find(({ name }) => name === set.bag) ?? bags[0];
  const href = ringHref(view.pick, bag?.name);
  const names = [...view.charms, ...(view.tag ? [view.tag] : [])].map(
    ({ product }) => product.name,
  );
  return (
    <article className="sk-set">
      {bag && (
        <Link href={href} aria-label={`${set.name} 조합 바꾸기`}>
          <BagView bag={bag} view={view} eager={eager} />
        </Link>
      )}
      <div className="sk-set-text">
        <h3>{set.name}</h3>
        {set.text && <p>{set.text}</p>}
        <p className="sk-set-sum">
          <b>{formatMoney(view.price)}</b>
          <span>{formatGrams(view.grams)}</span>
        </p>
        <p className="sr-only">{names.join(", ")}</p>
        <div className="sk-set-buy">
          <AddRing view={view} label="이대로 담기" />
          <Button size="lg" variant="outline" asChild>
            <Link href={href}>조합 바꾸기</Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
