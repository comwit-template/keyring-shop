import type { Hang, ProductView, SkuView } from "@/lib/commerce";

/** 벽, 내 고리, 상세가 함께 쓰는 전체 상품. 같은 캐시를 읽는다. */
export const ALL_PRODUCTS = {
  filter: { search: "", status: "" },
  pageable: { page: 1, limit: 100 },
};

/** 고리 하나에 고른 것. 모두 SKU 코드다. 주소, 장바구니, 완성품이 같은 모양을 쓴다. */
export type RingPick = {
  /** 고리. 비우면 가게의 첫 고리다. */
  base: string;
  /** 왼쪽부터 걸린 순서. */
  charms: string[];
  /** 이름표. 비우면 달지 않는다. */
  tag: string;
  /** 이름표에 새긴 글자. */
  mark: string;
};
/** 한 고리에 거는 참의 수와 새기는 글자 수. 관리자의 연결 설정에서 고친다. */
export type RingLimits = { max: number; letters: number };
/** 서버는 DB 에서 읽은 줄로, 화면은 `ProductView` 로 같은 규칙을 쓴다. */
export type RingProduct = Pick<ProductView, "id" | "images" | "detail"> & {
  skus: Pick<SkuView, "code" | "options" | "active" | "available" | "price">[];
};
export type Piece<P extends RingProduct = ProductView> = {
  product: P;
  sku: P["skus"][number];
  hang: Hang;
};

export const emptyRing = (): RingPick => ({
  base: "",
  charms: [],
  tag: "",
  mark: "",
});
export const isEmptyRing = (pick: RingPick) => !pick.charms.length && !pick.tag;

/** 영문 대문자와 숫자만 새긴다. */
export const cleanMark = (text: string, letters: number) =>
  text
    .normalize("NFKC")
    .toUpperCase()
    .replaceAll(/[^A-Z0-9]/g, "")
    .slice(0, letters);

/** 주소와 장바구니에 남기는 한 줄. SKU 코드에는 점과 물결표가 들어가지 않는다. */
export const ringKey = ({ base, charms, tag, mark }: RingPick) =>
  [base, tag, ...charms].join(".") + (tag && mark ? "~" + mark : "");

export function parseRing(key: string): RingPick {
  const [codes = "", mark = ""] = key.split("~");
  const [base = "", tag = "", ...charms] = codes.split(".");
  return {
    base,
    tag,
    charms: [...new Set(charms.filter(Boolean))],
    mark: tag ? mark : "",
  };
}
export const ringHref = (pick: RingPick, bag?: string) =>
  `/ring?${new URLSearchParams({ r: ringKey(pick), ...(bag ? { bag } : {}) })}`;

export const isOpen = (sku: Pick<SkuView, "active" | "available">) =>
  sku.active && sku.available > 0;
/** 가장 앞의 살 수 있는 옵션. 모두 품절이면 첫 옵션을 보여 주기만 한다. */
export const buyableSku = (product: ProductView): SkuView | undefined =>
  product.skus.find(isOpen);
export const defaultSku = (product: ProductView): SkuView | undefined =>
  buyableSku(product) ?? product.skus[0];

export const productsOf = (products: ProductView[], kind: Hang["kind"]) =>
  products.filter(
    (product) => product.detail.hang?.kind === kind && product.images[0],
  );

export function findPiece<P extends RingProduct>(
  products: P[],
  code: string,
  kind?: Hang["kind"],
): Piece<P> | undefined {
  for (const product of products) {
    const sku = product.skus.find((item) => item.code === code);
    const { hang } = product.detail;
    if (sku && hang && product.images[0] && (!kind || hang.kind === kind))
      return { product, sku, hang };
  }
  return undefined;
}
/** 옵션에 정한 색. 물들이는 자리가 없는 상품은 빈 글. */
export const tintOf = ({ product, sku, hang }: Piece) =>
  (hang.tint &&
    product.detail.swatches.find(({ value }) =>
      sku.options.some((option) => option.value === value),
    )?.color) ||
  "";

export type RingView = {
  pick: RingPick;
  base: Piece | undefined;
  charms: Piece[];
  tag: Piece | undefined;
  /** 장바구니에 담기는 것 모두. 고리, 이름표, 참의 차례다. */
  pieces: Piece[];
  price: number;
  grams: number;
  /** 지금 살 수 없는 것. 비어 있어야 담긴다. */
  soldOut: Piece[];
};

/** 없는 상품은 빼고, 고리를 고르지 않았으면 첫 고리에 건다. 개수와 글자 수를 넘은 것도 덜어 낸다. */
export function resolveRing(
  products: ProductView[],
  pick: RingPick,
  { max, letters }: RingLimits,
): RingView {
  const [first] = productsOf(products, "ring");
  const firstSku = first && defaultSku(first);
  const base =
    findPiece(products, pick.base, "ring") ??
    (firstSku && findPiece(products, firstSku.code, "ring"));
  const seen = new Set<string>();
  const charms = pick.charms
    .flatMap((code) => findPiece(products, code, "charm") ?? [])
    .filter(({ product }) => !seen.has(product.id) && seen.add(product.id))
    .slice(0, max);
  const tag = findPiece(products, pick.tag, "tag");
  const pieces = [base, tag, ...charms].filter((piece) => piece !== undefined);
  return {
    pick: {
      base: base?.sku.code ?? "",
      charms: charms.map(({ sku }) => sku.code),
      tag: tag?.sku.code ?? "",
      mark: tag ? cleanMark(pick.mark, letters) : "",
    },
    base,
    charms,
    tag,
    pieces,
    price: pieces.reduce((sum, { sku }) => sum + sku.price, 0),
    grams: pieces.reduce((sum, { hang }) => sum + hang.grams, 0),
    soldOut: pieces.filter(({ sku }) => !isOpen(sku)),
  };
}

/** 참 하나를 `at` 자리에 건다. 이미 걸린 상품은 새 옵션으로 갈아 건다. 다 찼으면 그대로다. */
export function hangCharm(
  products: ProductView[],
  pick: RingPick,
  code: string,
  max: number,
  at = pick.charms.length,
): RingPick {
  const id = findPiece(products, code, "charm")?.product.id;
  if (!id) return pick;
  const old = pick.charms.findIndex(
    (item) => findPiece(products, item)?.product.id === id,
  );
  if (old >= 0)
    return {
      ...pick,
      charms: pick.charms.map((item, i) => (i === old ? code : item)),
    };
  if (pick.charms.length >= max) return pick;
  const charms = [...pick.charms];
  charms.splice(Math.max(0, Math.min(at, charms.length)), 0, code);
  return { ...pick, charms };
}
export const dropCharm = (pick: RingPick, code: string): RingPick => ({
  ...pick,
  charms: pick.charms.filter((item) => item !== code),
});
/** 걸린 참을 `to` 번째 자리로 옮긴다. 끝을 넘으면 끝에 둔다. */
export function moveCharm(pick: RingPick, code: string, to: number): RingPick {
  const from = pick.charms.indexOf(code);
  const target = Math.max(0, Math.min(to, pick.charms.length - 1));
  if (from < 0 || from === target) return pick;
  const charms = pick.charms.filter((item) => item !== code);
  charms.splice(target, 0, code);
  return { ...pick, charms };
}

/**
 * 담거나 주문하기 전에 서버와 견본이 함께 보는 규칙. 가격과 재고는 여기서 보지 않는다.
 * 화면이 덜어 낸 것과 달리, 맞지 않으면 조용히 고치지 않고 멈춘다.
 */
export function checkRing<P extends RingProduct>(
  products: P[],
  key: string,
  { max, letters }: RingLimits,
): Piece<P>[] {
  const pick = parseRing(key);
  const base = findPiece(products, pick.base, "ring");
  const tag = findPiece(products, pick.tag, "tag");
  const charms = pick.charms.flatMap(
    (code) => findPiece(products, code, "charm") ?? [],
  );
  if (ringKey(pick) !== key || !base || charms.length !== pick.charms.length)
    throw new Error("고리에 걸린 상품을 다시 확인해 주세요.");
  if (pick.tag && !tag) throw new Error("이름표를 다시 골라 주세요.");
  if (isEmptyRing(pick)) throw new Error("참을 하나 이상 걸어 주세요.");
  if (charms.length > max)
    throw new Error(`한 고리에는 참을 ${max}개까지 걸 수 있어요.`);
  if (new Set(charms.map(({ product }) => product.id)).size !== charms.length)
    throw new Error("같은 참은 하나씩만 걸 수 있어요.");
  if (pick.mark !== cleanMark(pick.mark, letters))
    throw new Error(`이니셜은 영문과 숫자 ${letters}자까지 새길 수 있어요.`);
  return [base, ...(tag ? [tag] : []), ...charms];
}

/** 고리 위에서 걸리는 자리. 단위는 mm 이고 고리 사진의 왼쪽 위가 0 이다. */
export type Spot = { x: number; y: number; turn: number; z: number };
/** 작은 고리들이 아래로 모이는 폭. 고리가 크면 좁은 각도에 모인다. */
const GAP_MM = 15.5;
const MAX_SPREAD = 74;

/** 참은 무게로 아래쪽에 모이고, 가운데에서 멀수록 옆 참에 밀려 조금 기운다. */
export function ringSpots(hang: Hang, count: number): Spot[] {
  const loop = hang.loop ?? { x: 0.5, y: 0.5, r: 0.45 };
  const r = loop.r * hang.side;
  const step =
    count > 1
      ? Math.min((GAP_MM / r) * (180 / Math.PI), (MAX_SPREAD * 2) / (count - 1))
      : 0;
  const middle = (count - 1) / 2;
  return Array.from({ length: count }, (_, i) => {
    const angle = (i - middle) * step;
    const rad = (angle * Math.PI) / 180;
    return {
      x: loop.x * hang.side + Math.sin(rad) * r,
      y: loop.y * hang.side + Math.cos(rad) * r,
      turn: -angle * 0.16,
      // 가운데가 앞, 바깥이 뒤. 같은 거리면 오른쪽이 앞이다.
      z: Math.round((middle - Math.abs(i - middle)) * 2) + (i > middle ? 1 : 0),
    };
  });
}
/** 고리 사진의 왼쪽 위에서 잰 가로 위치(mm)에 가장 가까운 자리. 끌어 놓을 때 쓴다. */
export function nearestSpot(hang: Hang, count: number, x: number): number {
  const spots = ringSpots(hang, count);
  let best = 0;
  for (const [i, spot] of spots.entries())
    if (Math.abs(spot.x - x) < Math.abs(spots[best].x - x)) best = i;
  return best;
}
/** 가장 긴 참의 끝까지 잰 전체 높이(mm). 화면이 이 높이에 맞춰 크기를 정한다. */
export function ringHeight({ base, charms, tag }: RingView): number {
  if (!base) return 0;
  const hung = [...charms, ...(tag ? [tag] : [])];
  const spots = ringSpots(base.hang, hung.length);
  return Math.max(
    base.hang.side,
    ...hung.map(({ hang }, i) => spots[i].y + hang.length),
  );
}

type Line = {
  ring: string;
  quantity: number;
  unitPrice: number;
  purchasable?: boolean;
};
/** 장바구니와 주문의 줄을 완성한 고리와 낱개로 나눈다. */
export function splitRings<T extends Line>(items: T[]) {
  const rings = new Map<string, T[]>();
  for (const item of items)
    if (item.ring)
      rings.set(item.ring, [...(rings.get(item.ring) ?? []), item]);
  return {
    loose: items.filter((item) => !item.ring),
    rings: [...rings].map(([key, lines]) => ({
      key,
      lines,
      quantity: Math.max(...lines.map((line) => line.quantity)),
      unitPrice: lines.reduce((sum, line) => sum + line.unitPrice, 0),
      purchasable: lines.every((line) => line.purchasable !== false),
    })),
  };
}
/** 장바구니에 세는 개수. 고리는 걸린 참의 수와 상관없이 하나다. */
export const countItems = (items: Line[]) => {
  const { loose, rings } = splitRings(items);
  return [...loose, ...rings].reduce((sum, line) => sum + line.quantity, 0);
};
export const formatGrams = (grams: number) =>
  `${Math.round(grams).toLocaleString("ko-KR")}g`;
