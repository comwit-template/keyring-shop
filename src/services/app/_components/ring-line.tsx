"use client";
import type { CSSProperties } from "react";
import type { ProductView } from "@/lib/commerce";
import {
  ALL_PRODUCTS,
  parseRing,
  resolveRing,
  ringHeight,
  type RingLimits,
  type RingView,
} from "@/lib/ring";
import { useCatalog } from "@/services/app/state/catalog";
import { RingFigure } from "./piece";

/** 장바구니와 주문에 담긴 고리를 다시 그리려고 상품을 읽는다. 읽기 전에는 이름만 보인다. */
export function useRingViews() {
  const { products, limits } = useCatalog((s) => ({
    products: s.list.load(ALL_PRODUCTS).data.items,
    limits: s.home.load().data?.ring,
  }));
  return { products, limits };
}
const roomy: RingLimits = { max: 8, letters: 6 };

/** 완성한 고리의 작은 그림. 상품이 없어졌으면 빈 벽만 남긴다. */
export function RingThumb({
  ringKey,
  products,
}: {
  ringKey: string;
  products: ProductView[];
}) {
  const view = resolveRing(products, parseRing(ringKey), roomy);
  return <RingPicture view={view} className="sk-thumb" />;
}
/** 고리 전체가 들어오게 크기를 맞춘 그림. */
export function RingPicture({
  view,
  className = "",
}: {
  view: RingView;
  className?: string;
}) {
  return (
    <span className={`sk-ring-picture ${className}`} aria-hidden="true">
      {view.base && (
        <span
          className="sk-hang-point"
          style={
            {
              "--mm": `calc(86cqh / ${Math.ceil(ringHeight(view))})`,
            } as CSSProperties
          }
        >
          <RingFigure view={view} thumb />
        </span>
      )}
    </span>
  );
}
