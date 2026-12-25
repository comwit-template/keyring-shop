"use client";

import { Suspense, useState } from "react";
import { keepPreviousKey } from "@/lib/state";
import type { ProductView } from "@/lib/commerce";
import { useCatalog } from "@/services/app/state/catalog";
import { useMobile } from "@comwit/ui";
import { ShopFooter } from "@/services/app/_components/shop-footer";
import { formatGrams, buyableSku, findPiece } from "@/lib/ring";
import { CharmShow } from "./charm-show";
import { MoreCharms } from "./more-charms";
import { OnBag } from "./on-bag";
import { usePurchase } from "./purchase";
import { Story } from "./story";
import { ProductNotFound } from "./not-found";

export { ProductDetailSkeleton } from "./skeleton";
export { ProductNotFound } from "./not-found";

// 상품 상세. 디자인은 섹션 파일로 나눠 바꾼다(page.ai.md). 담기는 useCart.actions.
//
// 진입 셋이 같은 `.suspend(id)` 한 줄을 탄다(state.ai.md → Detail seed).
//   - 직접 진입·새로고침·공유·봇: suspend → 같은 요청에서 SSR(SEO), 결과는 클라 캐시로 스트리밍.
//   - 목록에서 소프트 내비: detail 모델의 `seed` 가 list 캐시의 항목을 찾아 바로 그린다(`isPartial: true`, 스켈레톤 없음).
//     커밋 뒤 백그라운드로 전체 상세를 다시 받아 최신 재고로 올라간다.
//   - 목록 캐시가 없는 소프트 내비(장바구니 → 상품): 클라에서 기다리는 동안 스켈레톤.
// 가방에 단 모습과 같이 걸 참은 다른 상품이 필요해 OnBag 과 MoreCharms 가 자기 Suspense 경계 안에서 따로 조회한다.
export default function ProductDetail({
  productId,
}: {
  productId: string | undefined;
}) {
  const catalog = useCatalog((state) => ({
    // 뒤로 가는 동안 라우터에서 ID가 사라져도 이 화면의 마지막 조회를 유지한다.
    detail: state.detail.suspend(productId ?? keepPreviousKey),
    actions: state.actions,
  }));
  const product = catalog.detail.data;
  if (productId == null && !product && !catalog.detail.isSuccess) return null;

  // 없는 상품은 queryFn 이 null 을 돌려준다(목록 캐시에 남은 삭제 상품도 재조회가 null). 오류는 not-found 가 아니다:
  // seed 위에서 재조회가 실패하면 `isError` 와 함께 목록 항목이 그대로 남는다.
  if (!product) return <ProductNotFound />;

  // 이 템플릿의 목록 항목은 곧 상세(같은 presentProduct)라 `isPartial` 동안에도 모든 필드가 있다.
  // 상세에만 있는 필드를 더하면 `catalog.detail.isPartial ? <SectionBones /> : <Section data={product.x} />` 로 가른다.
  return (
    <ProductBody
      key={product.id}
      product={product}
      partial={catalog.detail.isPartial}
    />
  );
}

function ProductBody({
  product,
  partial,
}: {
  product: ProductView;
  partial: boolean;
}) {
  const { isMobile } = useMobile();
  const [chosen, setChosen] = useState("");
  const sku =
    product.skus.find(({ id }) => id === chosen) ??
    buyableSku(product) ??
    product.skus[0];
  const piece = sku && findPiece([product], sku.code);
  // 옵션을 고르면 관리자에서 연결한 사진을 맨 앞에 둔다.
  const linked = product.detail.swatches.find(
    ({ value, image }) =>
      image && sku?.options.some((option) => option.value === value),
  )?.image;
  // 거는 상품의 첫 사진은 바탕을 지운 것이라 크게 걸어 보여 주고, 나머지 사진만 아래에 잇는다.
  const images = (piece ? product.images.slice(1) : product.images).toSorted(
    (a, b) => Number(b.url === linked) - Number(a.url === linked),
  );
  const { label, hang } = product.detail;
  const purchase = usePurchase({
    product,
    sku,
    mobile: isMobile,
    onSelect: ({ id }) => setChosen(id),
  });
  return (
    <>
      <main
        aria-busy={partial}
        className="shop-detail"
        data-mobile={isMobile || undefined}
      >
        <div className="shop-gallery">
          {piece && <CharmShow piece={piece} />}
          {images.map((image, index) => (
            <img
              key={image.url}
              src={image.url}
              width={image.width}
              height={image.height}
              alt={`${product.name} ${index + 1}`}
              loading={index === 0 && !piece ? "eager" : "lazy"}
            />
          ))}
        </div>
        <section className="shop-product-info">
          {label && (
            <p className="sk-label" aria-hidden="true">
              {label}
            </p>
          )}
          <h1>{product.name}</h1>
          {hang && (
            <p className="sk-spec">
              {hang.width}×{hang.length}mm · {formatGrams(hang.grams)}
            </p>
          )}
          <p className="shop-description">{product.description}</p>
          {purchase.options}
        </section>
        <Story
          detail={product.detail}
          bag={
            piece && (
              <Suspense>
                <OnBag piece={piece} />
              </Suspense>
            )
          }
        />
        <Suspense>
          <MoreCharms product={product} />
        </Suspense>
        {purchase.bar}
      </main>
      {!isMobile && <ShopFooter />}
    </>
  );
}
