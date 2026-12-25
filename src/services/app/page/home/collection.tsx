"use client";
import type { RingLimits } from "@/lib/ring";
import type { StorefrontView } from "@/lib/storefront";
import { ProductCard } from "@/services/app/_components/product-card";

/** 상품 진열. 사진이 있으면 사진 옆에 두 칸씩 붙는다. */
export function Collection({
  collection: { title, image, products },
  limits,
}: {
  collection: Pick<
    StorefrontView["collections"][number],
    "title" | "image" | "products"
  >;
  limits: RingLimits;
}) {
  return (
    <section className="sk-collection" data-photo={image ? true : undefined}>
      <h2>{title}</h2>
      {image && (
        <img
          className="sk-collection-photo"
          src={image.url}
          width={image.width}
          height={image.height}
          alt=""
          loading="lazy"
        />
      )}
      <ul className="sk-grid">
        {products.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} limits={limits} />
          </li>
        ))}
      </ul>
    </section>
  );
}
