"use client";
import type { ProductView } from "@/lib/commerce";
import { ALL_PRODUCTS } from "@/lib/ring";
import { ProductCard } from "@/services/app/_components/product-card";
import { useCatalog } from "@/services/app/state/catalog";

/** 다른 소재의 참. 같은 종류보다 나란히 걸었을 때 어울리는 것을 고른다. */
export function MoreCharms({ product }: { product: ProductView }) {
  const { products, limits } = useCatalog((s) => ({
    products: s.list.suspend(ALL_PRODUCTS).data.items,
    limits: s.home.suspend().data?.ring,
  }));
  const seen = new Set([product.categoryId]);
  const charms = products.filter(
    (item) => item.id !== product.id && item.detail.hang?.kind === "charm",
  );
  // 소재마다 하나씩 먼저 놓고 남은 자리를 채운다.
  const first = charms.filter(
    ({ categoryId }) => !seen.has(categoryId) && seen.add(categoryId),
  );
  const others = [
    ...first,
    ...charms.filter(
      (item) => !first.includes(item) && item.categoryId !== product.categoryId,
    ),
  ].slice(0, 5);
  if (!product.detail.hang || !others.length) return null;
  return (
    <section className="sk-same">
      <h2>같이 걸어 보세요</h2>
      <ul className="sk-grid">
        {others.map((item) => (
          <li key={item.id}>
            <ProductCard product={item} limits={limits} />
          </li>
        ))}
      </ul>
    </section>
  );
}
