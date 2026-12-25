"use client";
import Link from "next/link";
import { ALL_PRODUCTS, productsOf } from "@/lib/ring";
import { storefrontText as text } from "@/lib/ui-text";
import { SetCard } from "@/services/app/_components/set-card";
import { ShopFooter } from "@/services/app/_components/shop-footer";
import { useCatalog } from "@/services/app/state/catalog";
import { Collection } from "./collection";
import { EngraveTeaser } from "./engrave-teaser";
import { HookWall } from "./hook-wall";

export function HomeContent() {
  const { home, products } = useCatalog((s) => ({
    home: s.home.suspend().data,
    products: s.list.suspend(ALL_PRODUCTS).data.items,
  }));
  if (!home) return null;
  const { wall, ring, sets, bags, banners, collections, categories } = home;
  const hooks =
    productsOf(products, "ring").length > 0 &&
    productsOf(products, "charm").length > 0;
  const [tag] = productsOf(products, "tag");
  // 거는 상품을 아직 등록하지 않은 가게도 첫 화면에 상품이 나온다.
  const shelves =
    hooks || collections.length || !products.length
      ? collections
      : [{ title: text.allProducts, products: products.slice(0, 12) }];
  return (
    <main className="shop-home">
      {hooks && <HookWall wall={wall} limits={ring} products={products} />}
      {categories.length > 0 && (
        <nav aria-label={text.categories} className="shop-categories">
          <Link href="/products">{text.allCategories}</Link>
          {categories.map((category) => (
            <Link key={category.id} href={`/products?category=${category.id}`}>
              {category.name}
            </Link>
          ))}
        </nav>
      )}
      {shelves.map((collection, index) => (
        <Collection
          key={collection.title + index}
          collection={collection}
          limits={ring}
        />
      ))}
      {hooks && sets.length > 0 && (
        <section className="sk-sets-home">
          <header>
            <h2>{text.pages.sets}</h2>
            <Link href="/sets" className="sk-more">
              모두 보기
            </Link>
          </header>
          <div className="sk-sets">
            {sets.slice(0, 3).map((set) => (
              <SetCard
                key={set.name}
                set={set}
                products={products}
                bags={bags}
                limits={ring}
              />
            ))}
          </div>
        </section>
      )}
      {hooks && tag && <EngraveTeaser tag={tag} letters={ring.letters} />}
      {banners.length > 0 && (
        <section aria-label={text.banners} className="sk-banners">
          {banners.map((banner, index) => (
            <Link
              key={banner.image.url + index}
              href={banner.href}
              className="shop-banner"
              style={{ background: banner.color }}
            >
              <picture>
                {banner.mobileImage && (
                  <source
                    media="(max-width: 768px)"
                    srcSet={banner.mobileImage.url}
                    width={banner.mobileImage.width}
                    height={banner.mobileImage.height}
                  />
                )}
                <img
                  src={banner.image.url}
                  width={banner.image.width}
                  height={banner.image.height}
                  alt={banner.alt}
                  loading="lazy"
                />
              </picture>
              {(banner.title || banner.text) && (
                <span>
                  {banner.title && <b>{banner.title}</b>}
                  {banner.text}
                </span>
              )}
            </Link>
          ))}
        </section>
      )}
      <ShopFooter />
    </main>
  );
}
