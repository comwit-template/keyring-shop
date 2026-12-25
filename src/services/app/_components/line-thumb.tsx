"use client";
import type { ProductView } from "@/lib/commerce";
import type { ImageAsset } from "@/lib/image";
import { findPiece } from "@/lib/ring";
import { PieceThumb } from "./piece-thumb";
import { Shot } from "./shot";

/** 장바구니와 주문의 한 줄. 색을 고른 참은 그 색으로 그리고, 상품이 없어졌으면 남겨 둔 사진을 쓴다. */
export function LineThumb({
  line,
  products,
}: {
  line: { skuId: string; image: ImageAsset | null };
  products: ProductView[];
}) {
  const code = products
    .flatMap((product) => product.skus)
    .find((sku) => sku.id === line.skuId)?.code;
  const piece = findPiece(products, code ?? "");
  return piece ? (
    <span className="sk-shot sk-thumb">
      <PieceThumb piece={piece} />
    </span>
  ) : (
    <Shot image={line.image} className="sk-thumb" />
  );
}
