"use client";
import Link from "next/link";
import { useState } from "react";
import { Share2 } from "lucide-react";
import { formatMoney } from "@/lib/commerce";
import { Button } from "@/lib/components/ui/button";
import { toast } from "@/lib/components/ui/toast";
import {
  ALL_PRODUCTS,
  isEmptyRing,
  parseRing,
  productsOf,
  resolveRing,
  ringHref,
  type RingPick,
} from "@/lib/ring";
import { shopInfo } from "@/lib/shop-info";
import { storefrontText as text } from "@/lib/ui-text";
import { usePageParams } from "@/lib/use-page-params";
import { AddRing, RingSum } from "@/services/app/_components/add-ring";
import { BagView } from "@/services/app/_components/bag-view";
import {
  BoardHint,
  HookBoard,
  Peg,
  RingZone,
} from "@/services/app/_components/hook-board";
import { useMyRing } from "@/services/app/_components/use-my-ring";
import { useCatalog } from "@/services/app/state/catalog";
import { RingParts } from "./ring-parts";

/**
 * 내 고리. 주소에 고리가 적혀 있으면(친구가 보낸 주소, 완성품) 그 고리를 열고 주소를 고친다.
 * 내가 걸어 둔 고리는 "내 고리로 두기" 를 누를 때만 바뀐다.
 */
export function RingMaker() {
  const params = usePageParams("/ring");
  const { home, products } = useCatalog((s) => ({
    home: s.home.suspend().data,
    products: s.list.suspend(ALL_PRODUCTS).data.items,
  }));
  const { mine, setMine } = useMyRing();
  const [chosen, setChosen] = useState<string>();
  const sent = params.get("r");
  if (
    !home ||
    !productsOf(products, "ring").length ||
    !productsOf(products, "charm").length
  )
    return (
      <div className="shop-section">
        <h1 className="shop-page-title">{text.pages.ring}</h1>
        <p className="shop-empty">{text.empty}</p>
      </div>
    );
  const { ring: limits, bags } = home;
  const pick = sent === null ? mine : parseRing(sent);
  const view = resolveRing(products, pick, limits);
  const bagName = chosen ?? params.get("bag") ?? "";
  const bag = bags.find(({ name }) => name === bagName);
  // 서버를 기다리지 않고 바로 바꾼다. 받은 고리는 고친 대로 주소에 남아 다시 보낼 수 있다.
  const onPick = (next: RingPick) =>
    sent === null
      ? setMine(next)
      : window.history.replaceState(null, "", ringHref(next, bagName));

  async function share() {
    const url = new URL(ringHref(view.pick, bagName), window.location.href)
      .href;
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches)
        await navigator.share({ title: shopInfo.name, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("주소를 복사했어요. 열면 이 고리가 그대로 보여요.");
      }
    } catch (error) {
      // 공유 창을 닫은 것은 오류가 아니다.
      if (!(error instanceof DOMException && error.name === "AbortError"))
        toast.error("주소를 복사하지 못했어요.");
    }
  }

  return (
    <HookBoard
      className="sk-maker"
      products={products}
      limits={limits}
      pick={pick}
      onPick={onPick}
    >
      <div className="sk-bench">
        {bags.length > 0 && (
          <div className="sk-views" role="group" aria-label="보는 곳">
            {["", ...bags.map(({ name }) => name)].map((name) => (
              <Button
                key={name}
                variant="plain"
                size="none"
                aria-pressed={name === (bag?.name ?? "")}
                onClick={() => setChosen(name)}
              >
                {name || "벽"}
              </Button>
            ))}
          </div>
        )}
        {bag ? (
          <BagView
            eager
            bag={bag}
            view={view}
            label={`${bag.name}에 단 고리. 실제 크기 비율이에요.`}
          />
        ) : (
          <>
            <RingZone className="sk-bench-ring">
              <BoardHint />
            </RingZone>
            <ul className="sk-tray" aria-label={text.charms}>
              {productsOf(products, "charm").map((product) => (
                <Peg key={product.id} product={product} />
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="sk-panel">
        <h1 className="shop-page-title">
          {sent === null ? text.pages.ring : "받은 고리"}
        </h1>
        {sent !== null && (
          <p className="sk-sent">
            고쳐도 내 고리는 그대로 있어요.
            <Button
              variant="plain"
              size="none"
              className="sk-more"
              onClick={() => {
                setMine(view.pick);
                window.history.replaceState(null, "", "/ring");
              }}
            >
              내 고리로 두기
            </Button>
          </p>
        )}
        <RingParts
          view={view}
          products={products}
          limits={limits}
          onPick={onPick}
        />
        <RingSum view={view} limits={limits} />
        <div className="sk-panel-buy">
          <AddRing view={view} label={`${formatMoney(view.price)} 담기`} />
          <Button
            size="lg"
            variant="outline"
            disabled={isEmptyRing(view.pick)}
            onClick={() => void share()}
          >
            <Share2 />
            보내기
          </Button>
        </div>
        <div className="sk-before">
          {shopInfo.delivery && <p>배송 · {shopInfo.delivery}</p>}
          {shopInfo.exchange && <p>교환·반품 · {shopInfo.exchange}</p>}
          {view.pick.mark && shopInfo.engraved && <p>{shopInfo.engraved}</p>}
          <p>
            <Link href="/sets">완성품</Link>에서 골라 고칠 수도 있어요.
          </p>
        </div>
      </div>
    </HookBoard>
  );
}
