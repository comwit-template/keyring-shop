"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { Check, Plus } from "lucide-react";
import { formatPriceFrom, type ProductView } from "@/lib/commerce";
import { Button } from "@/lib/components/ui/button";
import { Skeleton } from "@/lib/components/ui/skeleton";
import {
  buyableSku,
  defaultSku,
  dropCharm,
  findPiece,
  hangCharm,
  type RingLimits,
} from "@/lib/ring";
import { storefrontText as text } from "@/lib/ui-text";
import { hookStyle, Nail, PiecePhoto } from "./piece";
import { useMyRing } from "./use-my-ring";

/**
 * 상품 카드(목록·홈 공용). 정식 상세 주소로 가는 평범한 `<Link>` 다. 상세는 detail 모델의 `seed` 가
 * list 캐시에서 이 항목을 찾아 바로 그린다(state.ai.md → Detail seed). 참은 모두 같은 비율로 못에 걸린다.
 */
export function ProductCard({
  product,
  limits,
  eager,
}: {
  product: ProductView;
  /** 주면 목록에서 바로 내 고리에 건다. */
  limits?: RingLimits;
  eager?: boolean;
}) {
  const soldOut = !buyableSku(product);
  const code = defaultSku(product)?.code ?? "";
  const piece = findPiece([product], code);
  const [image] = product.images;
  return (
    <div className="sk-card">
      <Link href={`/products/${product.id}`}>
        <span className="sk-cell" data-photo={piece ? undefined : true}>
          {piece ? (
            <span className="sk-hang-point">
              <Nail />
              <span className="sk-hook" style={hookStyle(piece)}>
                <PiecePhoto piece={piece} eager={eager} thumb />
              </span>
            </span>
          ) : (
            image && (
              <img
                src={image.thumb ?? image.url}
                width={image.width}
                height={image.height}
                alt=""
                loading={eager ? "eager" : "lazy"}
              />
            )
          )}
        </span>
        <span className="sk-card-text">
          <b>{product.name}</b>
          <span>
            {soldOut
              ? "품절"
              : formatPriceFrom(product.skus.map((item) => item.price))}
          </span>
        </span>
      </Link>
      {limits && piece?.hang.kind === "charm" && !soldOut && (
        <QuickHang product={product} code={code} limits={limits} />
      )}
    </div>
  );
}

function QuickHang({
  product,
  code,
  limits,
}: {
  product: ProductView;
  code: string;
  limits: RingLimits;
}) {
  const { mine, setMine } = useMyRing();
  const hung = mine.charms.find((item) => findPiece([product], item));
  const full = !hung && mine.charms.length >= limits.max;
  return (
    <Button
      variant="plain"
      size="none"
      className="sk-quick"
      aria-pressed={Boolean(hung)}
      aria-label={`${product.name} ${hung ? "고리에서 내리기" : "고리에 걸기"}`}
      title={full ? text.fullRing(limits.max) : undefined}
      disabled={full}
      onClick={() =>
        setMine(
          hung
            ? dropCharm(mine, hung)
            : // 다른 상품의 이름을 몰라도 되게, 걸린 것은 그대로 두고 끝에 하나를 더한다.
              {
                ...mine,
                charms: [
                  ...mine.charms,
                  ...hangCharm(
                    [product],
                    { ...mine, charms: [] },
                    code,
                    limits.max,
                  ).charms,
                ],
              },
        )
      }
    >
      {hung ? <Check /> : <Plus />}
      {hung ? text.unhang : text.hang}
    </Button>
  );
}

/** ProductCard 와 같은 자리·크기의 뼈대. 목록·홈 Suspense fallback 이 쓴다. */
export function ProductCardBones() {
  return (
    <div aria-hidden className="sk-card">
      <span className="sk-cell" style={{ opacity: 0.5 } as CSSProperties} />
      <span className="sk-card-text">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="mt-2 h-4 w-16" />
      </span>
    </div>
  );
}
