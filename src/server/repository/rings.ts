import "server-only";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { productDetailSchema } from "@/lib/commerce";
import { checkRing, parseRing, type RingProduct } from "@/lib/ring";
import { emptyStorefront, storefrontSchema } from "@/lib/storefront";
import { products, skus, storefrontContent } from "@/server/db/schema";
import { guard, type Executor } from "./commerce-support";

type Row = {
  sku: typeof skus.$inferSelect;
  product: typeof products.$inferSelect;
};

/** 고리 한 줄(`ringKey`)에 적힌 상품을 지금 파는 것에서 찾는다. 규칙에 맞지 않으면 담거나 주문하지 못한다. */
export async function ringPieces(tx: Executor, key: string): Promise<Row[]> {
  const { base, tag, charms } = parseRing(key);
  const codes = [base, tag, ...charms].filter(Boolean);
  const rows = codes.length
    ? await tx
        .select({ sku: skus, product: products })
        .from(skus)
        .innerJoin(products, eq(products.id, skus.productId))
        .where(
          and(
            inArray(skus.code, codes),
            isNull(skus.deletedAt),
            eq(skus.active, true),
            eq(products.status, "active"),
            isNull(products.deletedAt),
          ),
        )
    : [];
  const [home] = await tx
    .select({ content: storefrontContent.content })
    .from(storefrontContent)
    .where(
      and(
        eq(storefrontContent.slug, "home"),
        isNull(storefrontContent.deletedAt),
      ),
    );
  const { ring: limits } = home
    ? storefrontSchema.parse(JSON.parse(home.content))
    : emptyStorefront();
  const list = rows.map((row): RingProduct & { row: Row } => ({
    row,
    id: row.product.id,
    images: JSON.parse(row.product.images),
    detail: productDetailSchema.parse(JSON.parse(row.product.detail)),
    skus: [
      {
        code: row.sku.code,
        options: JSON.parse(row.sku.options),
        active: row.sku.active,
        available: row.sku.onHand - row.sku.reserved,
        price: row.sku.price,
      },
    ],
  }));
  return guard(() => checkRing(list, key, limits)).map(
    ({ product }) => product.row,
  );
}
