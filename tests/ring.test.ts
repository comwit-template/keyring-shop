import { expect, it } from "vitest";
import {
  checkRing,
  cleanMark,
  countItems,
  dropCharm,
  emptyRing,
  hangCharm,
  moveCharm,
  nearestSpot,
  parseRing,
  productsOf,
  resolveRing,
  ringHeight,
  ringKey,
  ringSpots,
  splitRings,
  type RingPick,
} from "@/lib/ring";
import { sampleData } from "@/lib/sample-shop";

const { products, home } = sampleData;
const limits = home.ring;
const charms = productsOf(products, "charm");
const [ring, small] = productsOf(products, "ring");
const [tag] = productsOf(products, "tag");
const open = charms.map((product) => product.skus.find((s) => s.available)!);
const codes = open.map((sku) => sku.code);
const full = (count = limits.max): RingPick => ({
  base: ring.skus[0].code,
  charms: codes.slice(0, count),
  tag: tag.skus[0].code,
  mark: "SK".slice(0, limits.letters),
});

it("writes a ring into one line and reads it back in the same order", () => {
  const pick = full();
  expect(parseRing(ringKey(pick))).toEqual(pick);
  const reversed = { ...pick, charms: pick.charms.toReversed() };
  expect(ringKey(reversed)).not.toBe(ringKey(pick));
  expect(parseRing(ringKey(emptyRing()))).toEqual(emptyRing());
  // 이름표를 내리면 새긴 글자도 남지 않는다.
  expect(ringKey({ ...pick, tag: "" })).not.toContain("~");
  // 주소로 온 이상한 글은 빈 고리로 연다.
  for (const text of ["", "~", "...", "x.y.z~가나", "없는것"])
    expect(resolveRing(products, parseRing(text), limits).charms).toEqual([]);
});

it("adds up price and weight, and names what is sold out", () => {
  const view = resolveRing(products, full(), limits);
  const parts = [ring, tag, ...charms.slice(0, limits.max)];
  expect(view.price).toBe(
    ring.skus[0].price +
      tag.skus[0].price +
      open.slice(0, limits.max).reduce((sum, sku) => sum + sku.price, 0),
  );
  expect(view.grams).toBe(
    parts.reduce((sum, product) => sum + product.detail.hang!.grams, 0),
  );
  expect(view.soldOut).toEqual([]);
  const gone = products.map((product) => ({
    ...product,
    skus: product.skus.map((sku) =>
      sku.code === codes[1] ? { ...sku, available: 0 } : sku,
    ),
  }));
  expect(
    resolveRing(gone, full(), limits).soldOut.map(({ sku }) => sku.code),
  ).toEqual([codes[1]]);
});

it("hangs, recolours, moves and drops charms within the limit", () => {
  let pick = emptyRing();
  for (const code of codes) pick = hangCharm(products, pick, code, limits.max);
  expect(pick.charms).toEqual(codes.slice(0, limits.max));
  // 다 찬 고리는 그대로다.
  expect(hangCharm(products, pick, codes[limits.max], limits.max)).toBe(pick);
  expect(hangCharm(products, pick, "없는-것", limits.max)).toBe(pick);

  // 같은 참의 다른 색은 하나 더 걸리지 않고 그 자리에서 바뀐다.
  const painted = charms.find((product) => product.skus.length > 1)!;
  const [first, second] = painted.skus;
  const one = hangCharm(
    products,
    { ...emptyRing(), charms: [first.code, codes.at(-1)!] },
    second.code,
    limits.max,
  );
  expect(one.charms).toEqual([second.code, codes.at(-1)]);

  const [a, b, c] = pick.charms;
  const three = { ...pick, charms: [a, b, c] };
  expect(moveCharm(three, a, 2).charms).toEqual([b, c, a]);
  expect(moveCharm(three, c, -5).charms).toEqual([c, a, b]);
  expect(moveCharm(three, a, 0)).toBe(three);
  expect(dropCharm(three, b).charms).toEqual([a, c]);
  expect(hangCharm(products, three, codes[4], limits.max, 1).charms).toEqual([
    a,
    codes[4],
    b,
    c,
  ]);
});

it("refuses to sell a ring that cannot be made", () => {
  const pick = full();
  const check = (change: Partial<RingPick>) => () =>
    checkRing(products, ringKey({ ...pick, ...change }), limits);
  expect(check({})()).toHaveLength(limits.max + 2);
  expect(check({ charms: [] })()).toHaveLength(2);
  expect(check({ charms: [], tag: "" })).toThrow("하나 이상");
  expect(check({ base: "" })).toThrow("다시 확인");
  expect(check({ base: codes[0] })).toThrow("다시 확인");
  expect(check({ charms: ["없는-것"] })).toThrow("다시 확인");
  expect(check({ charms: codes.slice(0, limits.max + 1) })).toThrow("개까지");
  expect(check({ mark: "SPARE" })).toThrow("새길 수");
  expect(check({ tag: codes[0] })).toThrow("이름표");
  const painted = charms.find((product) => product.skus.length > 1)!;
  expect(
    check({ charms: painted.skus.slice(0, 2).map((sku) => sku.code) }),
  ).toThrow("하나씩");
  // 같은 참을 두 번 적은 주소도 걸러진다.
  expect(() =>
    checkRing(products, [pick.base, "", codes[0], codes[0]].join("."), limits),
  ).toThrow("다시 확인");
});

it("engraves only capital letters and digits", () => {
  expect(cleanMark("sk", 2)).toBe("SK");
  expect(cleanMark(" 가s-7!x", 2)).toBe("S7");
  expect(cleanMark("ａｂ", 2)).toBe("AB");
});

it("hangs every charm on the wire, left to right, on both ring sizes", () => {
  for (const product of [ring, small]) {
    const hang = product.detail.hang!;
    const loop = hang.loop!;
    for (let count = 1; count <= 8; count++) {
      const spots = ringSpots(hang, count);
      expect(spots).toHaveLength(count);
      for (const [i, { x, y }] of spots.entries()) {
        // 걸리는 점은 고리의 둥근 선 위에 있고 가운데보다 아래다.
        expect(
          Math.hypot(x - loop.x * hang.side, y - loop.y * hang.side),
        ).toBeCloseTo(loop.r * hang.side, 5);
        expect(y).toBeGreaterThan(loop.y * hang.side);
        if (i) expect(x).toBeGreaterThan(spots[i - 1].x);
        expect(nearestSpot(hang, count, x)).toBe(i);
      }
      expect(spots[0].x + spots[count - 1].x).toBeCloseTo(
        2 * loop.x * hang.side,
        5,
      );
    }
  }
  // 긴 참이 걸리면 그만큼 길어진다.
  const long = charms.toSorted(
    (a, b) => b.detail.hang!.length - a.detail.hang!.length,
  )[0];
  const view = resolveRing(
    products,
    { ...emptyRing(), charms: [long.skus[0].code] },
    limits,
  );
  expect(ringHeight(view)).toBeGreaterThan(
    ring.detail.hang!.length + long.detail.hang!.length * 0.9,
  );
});

it("knows where every sample hangs and how big its picture is", () => {
  for (const { name, detail, images } of products) {
    const hang = detail.hang!;
    expect(hang, name).toBeTruthy();
    expect(images[0].width, name).toBe(images[0].height);
    // 물건이 사진 안에 다 들어 있다.
    if (hang.kind !== "ring")
      expect(hang.y * hang.side + hang.length, name).toBeLessThanOrEqual(
        hang.side,
      );
    expect(hang.width, name).toBeLessThanOrEqual(hang.side);
    expect(Math.abs(hang.x - 0.5), name).toBeLessThan(0.2);
    if (hang.kind === "ring") expect(hang.loop, name).toBeTruthy();
    if (hang.kind === "tag") expect(hang.mark, name).toBeTruthy();
  }
});

it("groups the lines of a finished ring and counts it as one", () => {
  const line = { quantity: 2, unitPrice: 1000 };
  const items = [
    { ...line, id: 1, ring: "a.b" },
    { ...line, id: 2, ring: "a.b", purchasable: false },
    { ...line, id: 3, ring: "" },
    { ...line, id: 4, ring: "a.c", quantity: 1 },
  ];
  const { rings, loose } = splitRings(items);
  expect(loose.map(({ id }) => id)).toEqual([3]);
  expect(
    rings.map(({ key, quantity, unitPrice, purchasable }) => [
      key,
      quantity,
      unitPrice,
      purchasable,
    ]),
  ).toEqual([
    ["a.b", 2, 2000, false],
    ["a.c", 1, 1000, true],
  ]);
  expect(countItems(items)).toBe(5);
});
