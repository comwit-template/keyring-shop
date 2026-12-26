"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ProductView, SkuView } from "@/lib/commerce";
import { Button } from "@/lib/components/ui/button";
import { ALL_PRODUCTS, hangCharm } from "@/lib/ring";
import { storefrontText as text } from "@/lib/ui-text";
import { useMyRing } from "@/services/app/_components/use-my-ring";
import { useCatalog } from "@/services/app/state/catalog";

/** 상세에서 바로 내 고리에 건다. 이미 걸린 것이면 고리를 보러 간다. */
export function HangButton({
  product,
  sku,
}: {
  product: ProductView;
  sku: SkuView;
}) {
  const router = useRouter();
  const { mine, setMine } = useMyRing();
  const { products, max } = useCatalog((s) => ({
    products: s.list.load(ALL_PRODUCTS).data.items,
    max: s.home.load().data?.ring.max ?? 5,
  }));
  const kind = product.detail.hang?.kind;
  if (kind === "tag")
    return (
      <Button size="lg" asChild>
        <Link href="/engrave">{text.pages.engrave}</Link>
      </Button>
    );
  const hung =
    kind === "ring" ? mine.base === sku.code : mine.charms.includes(sku.code);
  if (hung)
    return (
      <Button size="lg" asChild>
        <Link href="/ring">{text.pages.ring} 보기</Link>
      </Button>
    );
  if (kind === "ring")
    return (
      <Button
        size="lg"
        onClick={() => {
          setMine({ ...mine, base: sku.code });
          router.push("/ring");
        }}
      >
        이 고리로 변경
      </Button>
    );
  // 전체 상품을 아직 못 읽었으면 이 상품만으로도 걸 수 있다.
  const list = products.length ? products : [product];
  const next = hangCharm(list, mine, sku.code, max);
  return next === mine ? (
    <Button size="lg" asChild>
      <Link href="/ring">내 고리 보기 ({max}개)</Link>
    </Button>
  ) : (
    <Button size="lg" onClick={() => setMine(next)}>
      내 고리에 걸기
    </Button>
  );
}
