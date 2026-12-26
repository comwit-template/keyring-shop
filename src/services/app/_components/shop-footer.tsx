import Link from "next/link";
import { shopInfo } from "@/lib/shop-info";
import { storefrontText as text } from "@/lib/ui-text";

/** 가게 정보. 내용은 `src/lib/shop-info.ts` 에서 고친다. */
export function ShopFooter() {
  return (
    <footer className="shop-footer">
      <p className="sk-footer-mark" aria-hidden="true">
        {shopInfo.wordmark}
      </p>
      <nav aria-label="하단 메뉴">
        <Link href="/products">{text.allProducts}</Link>
        <Link href="/sets">{text.pages.sets}</Link>
        <Link href="/engrave">{text.pages.engrave}</Link>
        <Link href="/ring">{text.pages.ring}</Link>
        <Link href="/account/orders">{text.pages.orders}</Link>
      </nav>
      <p>
        {shopInfo.email && (
          <>
            <a href={`mailto:${shopInfo.email}`}>{shopInfo.email}</a>
            <br />
          </>
        )}
        {[shopInfo.phone, shopInfo.hours && `운영 시간 ${shopInfo.hours}`]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <p>
        {[
          shopInfo.company,
          shopInfo.owner && `대표 ${shopInfo.owner}`,
          shopInfo.businessNumber &&
            `사업자등록번호 ${shopInfo.businessNumber}`,
          shopInfo.mailOrderNumber && `통신판매업 ${shopInfo.mailOrderNumber}`,
          shopInfo.address,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
    </footer>
  );
}
