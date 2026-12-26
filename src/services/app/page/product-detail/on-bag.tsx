"use client";
import { useState } from "react";
import { Button } from "@/lib/components/ui/button";
import {
  ALL_PRODUCTS,
  productsOf,
  resolveRing,
  defaultSku,
  type Piece,
} from "@/lib/ring";
import { BagView } from "@/services/app/_components/bag-view";
import { useCatalog } from "@/services/app/state/catalog";

/** 이 상품을 단 가방. 고리를 보는 상품이면 참 셋을, 이름표면 예시 글자를 함께 건다. */
export function OnBag({ piece }: { piece: Piece }) {
  const { home, products } = useCatalog((s) => ({
    home: s.home.suspend().data,
    products: s.list.suspend(ALL_PRODUCTS).data.items,
  }));
  const [chosen, setChosen] = useState("");
  const bags = home?.bags ?? [];
  const bag = bags.find(({ name }) => name === chosen) ?? bags[0];
  if (!home || !bag || !productsOf(products, "ring").length) return null;
  const { kind } = piece.hang;
  const { code } = piece.sku;
  const some = productsOf(products, "charm")
    .slice(0, 3)
    .flatMap((product) => defaultSku(product)?.code ?? []);
  const view = resolveRing(
    products,
    {
      base: kind === "ring" ? code : "",
      charms: kind === "charm" ? [code] : kind === "ring" ? some : [],
      tag: kind === "tag" ? code : "",
      mark: kind === "tag" ? "SK" : "",
    },
    home.ring,
  );
  return (
    <section className="sk-on-bag">
      <BagView
        bag={bag}
        view={view}
        label={`${bag.name}에 단 ${piece.product.name}. 실제 크기 비율이에요.`}
      />
      <div>
        <h2>가방에 달았을 때 크기 비교</h2>
        <p>가방과 키링의 실제 크기 비율을 반영했습니다.</p>
        <div className="sk-views" role="group" aria-label="가방 고르기">
          {bags.map(({ name }) => (
            <Button
              key={name}
              variant="plain"
              size="none"
              aria-pressed={name === bag.name}
              onClick={() => setChosen(name)}
            >
              {name}
            </Button>
          ))}
        </div>
      </div>
    </section>
  );
}
