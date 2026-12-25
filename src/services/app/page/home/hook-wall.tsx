"use client";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { ProductView } from "@/lib/commerce";
import { Button } from "@/lib/components/ui/button";
import { productsOf, resolveRing } from "@/lib/ring";
import { shopInfo } from "@/lib/shop-info";
import type { StorefrontView } from "@/lib/storefront";
import { storefrontText as text } from "@/lib/ui-text";
import { AddRing, RingSum } from "@/services/app/_components/add-ring";
import {
  BoardHint,
  HookBoard,
  Peg,
  RingZone,
} from "@/services/app/_components/hook-board";
import { BrandPlate } from "@/services/app/_components/piece";
import { useMyRing } from "@/services/app/_components/use-my-ring";

/** 벽에 박힌 못의 수. */
const PEGS = 14;

/** 열쇠집 벽. 못에 걸린 참을 가운데 고리로 옮겨 건다. 휴대폰에서는 고리가 위에 남고 못이 아래로 이어진다. */
export function HookWall({
  wall,
  limits,
  products,
}: {
  wall: StorefrontView["wall"];
  limits: StorefrontView["ring"];
  products: ProductView[];
}) {
  const { mine, setMine } = useMyRing();
  const charms = productsOf(products, "charm");
  const picked = wall.productIds.flatMap(
    (id) => charms.find((product) => product.id === id) ?? [],
  );
  const pegs = (picked.length ? picked : charms).slice(0, PEGS);
  const view = resolveRing(products, mine, limits);
  const backdrop = wall.mobileImage ?? wall.image;
  const engrave = productsOf(products, "tag").length > 0;
  return (
    <HookBoard
      className="sk-wall"
      products={products}
      limits={limits}
      pick={mine}
      onPick={setMine}
      // 휴대폰에서 고리가 위에 남을 때, 지나가는 못을 가리는 같은 벽이다.
      style={
        (backdrop
          ? { "--wall-photo": `url("${backdrop.url}")` }
          : {}) as CSSProperties
      }
    >
      {wall.image && (
        <picture className="sk-suede">
          {wall.mobileImage && (
            <source
              media="(max-width: 768px)"
              srcSet={wall.mobileImage.url}
              width={wall.mobileImage.width}
              height={wall.mobileImage.height}
            />
          )}
          <img
            src={wall.image.url}
            width={wall.image.width}
            height={wall.image.height}
            alt=""
            fetchPriority="high"
          />
        </picture>
      )}
      <RingZone
        className="sk-center"
        before={
          <h1>
            <BrandPlate>{shopInfo.wordmark}</BrandPlate>
          </h1>
        }
      >
        <div className="sk-receipt">
          <BoardHint />
          <RingSum view={view} limits={limits} />
          <div className="sk-receipt-buy">
            {engrave && (
              <Button size="lg" variant="outline" asChild>
                <Link href="/engrave">
                  {view.pick.mark ? `이니셜 ${view.pick.mark}` : "이니셜"}
                </Link>
              </Button>
            )}
            <AddRing view={view} label="담기" />
          </div>
        </div>
      </RingZone>
      <ul className="sk-pegs" aria-label={text.charms}>
        {pegs.map((product) => (
          <Peg key={product.id} product={product} eager />
        ))}
      </ul>
    </HookBoard>
  );
}
