import { existsSync, readFileSync } from "node:fs";
import sharp from "sharp";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { productDetailSchema } from "@/lib/commerce";
import {
  sampleCart,
  sampleCatalog,
  sampleData,
  sampleOrders,
} from "@/lib/sample-shop";
import { checkRing, parseRing, productsOf, ringKey } from "@/lib/ring";
import { SETUP_PROMPT } from "@/lib/setup-prompt";
import { samplePhotos } from "../scripts/seed/catalog";

vi.mock("@/server/repository", () => ({}));

function browser(blocked = false) {
  const saved = new Map<string, string>();
  const localStorage = {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem(key: string, value: string) {
      if (blocked) throw new Error("storage is blocked");
      saved.set(key, value);
    },
  };
  vi.stubGlobal("window", { localStorage });
  vi.stubGlobal("localStorage", localStorage);
}
beforeEach(() => browser());
afterEach(() => vi.unstubAllGlobals());

const { products, categories, home } = sampleData;

it("links every banner, section, category and swatch to something that exists", async () => {
  const links = [
    "/products",
    ...categories.map((category) => "/products?category=" + category.id),
    ...products.map((product) => "/products/" + product.id),
  ];
  for (const { href } of home.banners)
    expect([...links, "/sets", "/ring", "/engrave"]).toContain(href);
  for (const id of home.wall.productIds)
    expect(links).toContain("/products/" + id);
  // 완성품은 모두 그대로 살 수 있고, 적힌 가방이 있다.
  for (const set of home.sets) {
    for (const { sku } of checkRing(products, set.ring, home.ring))
      expect(sku.available, set.name).toBeGreaterThan(0);
    expect(home.bags.map(({ name }) => name)).toContain(set.bag);
  }
  for (const section of home.collections)
    expect(section.products.length).toBeGreaterThan(0);
  for (const category of categories)
    expect(products.some((p) => p.categoryId === category.id)).toBe(true);
  for (const product of products) {
    const values = product.skus.flatMap((sku) =>
      sku.options.map((option) => option.value),
    );
    for (const { value, image } of product.detail.swatches) {
      expect(values).toContain(value);
      if (image) expect(product.images.map((i) => i.url)).toContain(image);
    }
  }
  expect(new Set(products.map((p) => p.slug)).size).toBe(products.length);
});

it("has every picture file and stays inside the limits of the admin form", () => {
  for (const file of Object.values(samplePhotos()))
    expect(existsSync(file), file).toBe(true);
  const absolute = JSON.stringify(products.map((p) => p.detail)).replaceAll(
    '"/sample/',
    '"https://assets.invalid/',
  );
  for (const detail of JSON.parse(absolute))
    expect(productDetailSchema.parse(detail)).toEqual(detail);
});

it("has a colour for every option it paints on screen", () => {
  for (const { name, detail, skus } of products)
    if (detail.hang?.tint)
      for (const { options } of skus)
        expect(
          detail.swatches.find(({ value }) => value === options[0].value)
            ?.color,
          `${name} ${options[0].value}`,
        ).toMatch(/^#/);
});

it("warns about age and small parts and claims no material it cannot prove", () => {
  for (const { name, detail } of products) {
    expect(detail.notice, name).toMatch(/14세 이상/);
    expect(detail.notice, name).toMatch(/알레르기/);
  }
  expect(JSON.stringify(sampleData)).not.toMatch(
    /순금|순은|24K|18K|14K|925|무니켈|알레르기 걱정|KC ?인증/,
  );
});

it("uses each photo at the ratio of its place and keeps cut-outs transparent", async () => {
  const cut = new Set(
    products.flatMap(({ images, detail }) => [
      images[0].url,
      ...Object.values(detail.hang?.tint ?? {}).map(({ url }) => url),
    ]),
  );
  for (const [url, file] of Object.entries(samplePhotos())) {
    const { width, height, hasAlpha } = await sharp(file).metadata();
    const ratio = /wall-m/.test(url)
      ? 9 / 16
      : /banner.*-m/.test(url) || /bag-/.test(url)
        ? 4 / 5
        : /wall|banner/.test(url)
          ? 16 / 9
          : 1;
    expect(width! / height!, url).toBeCloseTo(ratio, 2);
    if (cut.has(url)) expect(hasAlpha, url).toBe(true);
  }
});

it("filters by category and searches names without spaces", async () => {
  const find = async (search: string, categoryId?: string) =>
    (
      await sampleCatalog.findAll(
        { search, categoryId, status: "" },
        { page: 1, limit: 50 },
      )
    ).items;
  const [first] = products;
  expect(
    (await find(first.name.replaceAll(" ", ""))).map((p) => p.id),
  ).toContain(first.id);
  expect(await find("", first.categoryId!)).toEqual(
    products.filter((p) => p.categoryId === first.categoryId),
  );
  expect(await sampleCatalog.find("없는 상품")).toBeNull();
});

it.each([
  ["saved", false],
  ["blocked", true],
])(
  "keeps the cart and orders in the browser when storage is %s",
  async (_name, blocked) => {
    browser(blocked);
    await sampleCart.setQuantity(products[0].skus[0].id, 2);
    const cart = await sampleCart.find();
    expect(cart.items).toMatchObject([
      { productId: products[0].id, quantity: 2, purchasable: true },
    ]);
    expect(cart.total).toBe(cart.subtotal + cart.shippingFee);
    await expect(
      sampleCart.setQuantity(products[0].skus[0].id, 1000),
    ).rejects.toThrow("까지 담을 수 있어요");

    const id = await sampleOrders.place();
    expect((await sampleCart.find()).items).toEqual([]);
    expect(await sampleOrders.find(id)).toMatchObject({
      total: cart.total,
      paymentLabel: "결제 없음",
      items: [{ name: products[0].name, quantity: 2 }],
    });
    await expect(sampleOrders.place()).rejects.toThrow("장바구니");
  },
);

it("puts a finished ring in the cart as one set and shares the stock with single charms", async () => {
  const [ring] = productsOf(products, "ring");
  const [tag] = productsOf(products, "tag");
  const [a, b] = productsOf(products, "charm");
  const key = ringKey({
    base: ring.skus[0].code,
    charms: [b.skus[0].code, a.skus[0].code],
    tag: tag.skus[0].code,
    mark: "SK",
  });
  const price = [ring, tag, a, b].reduce((sum, p) => sum + p.skus[0].price, 0);
  await sampleCart.setRing(key, 2);
  let cart = await sampleCart.find();
  expect(cart.items.map(({ ring, quantity }) => [ring, quantity])).toEqual(
    Array.from({ length: 4 }, () => [key, 2]),
  );
  expect(cart.subtotal).toBe(price * 2);

  // 고리에 둘이 들어 있으니 낱개는 남은 만큼만 담긴다.
  const { id, available } = a.skus[0];
  await expect(sampleCart.setQuantity(id, available - 1)).rejects.toThrow(
    "담을 수 있어요",
  );
  await sampleCart.setQuantity(id, available - 2);
  await expect(sampleCart.setRing(key, 3)).rejects.toThrow("담을 수 있어요");
  cart = await sampleCart.find();
  expect(cart.items.every((line) => line.purchasable)).toBe(true);
  expect(cart.items.filter((line) => line.skuId === id)).toHaveLength(2);
  // 고리 하나를 빼면 걸린 것이 모두 빠지고 낱개는 남는다.
  await sampleCart.setRing(key, 0);
  expect((await sampleCart.find()).items).toMatchObject([
    { skuId: id, ring: "", quantity: available - 2 },
  ]);

  await sampleCart.setRing(key, 1);
  const order = await sampleOrders.find(await sampleOrders.place());
  expect(order.items.filter((item) => item.ring === key)).toHaveLength(4);
  expect(parseRing(key).mark).toBe("SK");
  expect((await sampleCart.find()).items).toEqual([]);
  await expect(sampleCart.setRing("없는.고리", 1)).rejects.toThrow();
});

it("shows the same setup message in the admin guide, README and AGENTS", () => {
  for (const file of ["README.md", "AGENTS.md"]) {
    // 인용 표시와 들여쓰기만 떼고 줄까지 비교한다.
    const text = readFileSync(file, "utf8").replaceAll(/^ *> ?/gm, "");
    expect(text, file).toContain(SETUP_PROMPT);
  }
  // 작업 화면의 입력칸에 그대로 들어간다. 채울 빈칸이 줄마다 하나씩 있어야 한다.
  expect(SETUP_PROMPT.length).toBeLessThanOrEqual(1000);
  const blanks = SETUP_PROMPT.split("\n").filter((line) => line.endsWith(":"));
  expect(blanks.length).toBeGreaterThanOrEqual(5);
  expect(blanks.length).toBeLessThanOrEqual(8);
});
