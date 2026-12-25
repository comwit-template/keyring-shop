import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import type { ProductView } from "@/lib/commerce";
import type { StorefrontView } from "@/lib/storefront";
const state = vi.hoisted(() => ({
  home: {} as StorefrontView,
  products: [] as ProductView[],
}));
vi.mock("@/services/app/state/catalog", () => ({
  useCatalog: (select: (state: unknown) => unknown) =>
    select({
      home: { suspend: () => ({ data: state.home }) },
      list: { suspend: () => ({ data: { items: state.products } }) },
    }),
}));
vi.mock("@/services/app/state/ring", () => ({
  useRing: (select: (state: unknown) => unknown) =>
    select({
      mine: { base: "", charms: [], tag: "", mark: "" },
      actions: { restore() {}, set() {} },
    }),
}));
vi.mock("@/services/app/state/cart", () => ({
  useCart: () => ({ busy: false, error: null, actions: {} }),
}));
vi.mock("@/services/app/state/user", () => ({ useUser: () => ({ id: "a" }) }));
import { sampleData } from "@/lib/sample-shop";
import { emptyStorefront } from "@/lib/storefront";
import { HomeContent } from "@/services/app/page/home/content";

const render = () => renderToStaticMarkup(createElement(HomeContent));
const pegs = (html: string) =>
  [...html.matchAll(/data-nail="([^"]+)"/g)].map(([, id]) => id);

it("hangs the charms the administrator chose on the first screen, then the finished rings and banners", () => {
  state.products = sampleData.products;
  state.home = sampleData.home;
  const html = render();
  expect(pegs(html)).toEqual(state.home.wall.productIds);
  expect(html).toContain('aria-label="내 고리"');
  expect(html.indexOf("sk-pegs")).toBeLessThan(html.indexOf("sk-sets-home"));
  expect(html.indexOf("sk-sets-home")).toBeLessThan(
    html.indexOf('aria-label="가게 소식"'),
  );
  state.home = {
    ...state.home,
    wall: { productIds: state.home.wall.productIds.slice(3, 5) },
    banners: [],
  };
  const fewer = render();
  expect(pegs(fewer)).toEqual(state.home.wall.productIds);
  expect(fewer).not.toContain('aria-label="가게 소식"');
});

it("still shows products when nothing hangs yet, and only charms that exist on the wall", () => {
  state.products = sampleData.products.slice(0, 6).map((product) => ({
    ...product,
    detail: { ...product.detail, hang: null },
  }));
  state.home = {
    ...emptyStorefront(),
    name: "Shop",
    collections: [],
    categories: [
      {
        id: "category",
        name: "Registered category",
        slug: "category",
        image: null,
      },
    ],
  };
  const html = render();
  expect(html).not.toContain("sk-wall");
  expect(html.match(/class="sk-card"/g)).toHaveLength(6);
  expect(html).toContain("Registered category");
  // 벽에 고르지 않은 가게는 참을 등록순으로 건다.
  state.products = sampleData.products;
  expect(pegs(render()).length).toBe(14);
});
