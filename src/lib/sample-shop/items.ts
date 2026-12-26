/**
 * 견본 상점의 내용. 연결하기 전에는 이 파일을 고치면 화면이 바뀌고, `pnpm seed:catalog` 가 그대로 DB 로 옮긴다.
 * 사진은 `public/sample/` 에 두고 확장자까지 적는다. 카테고리와 상품의 `id` 는 주소로도 쓰므로 영문 소문자, 숫자, 하이픈만 쓴다.
 * 참, 고리, 이름표의 사진은 바탕을 지운 정사각형이고, 사진 한 변의 실제 길이와 걸리는 점은 `hang.json` 에 있다(`pnpm charms:cut` 이 적는다).
 */
import places from "./hang.json" with { type: "json" };

type Option = { name: string; values: string[] };
export type SampleItem = {
  id: string;
  name: string;
  /** 상품명 곁에 작게 나오는 영어 이름. */
  label?: string;
  /** 아래 `categories` 의 id. */
  category: string;
  price: number;
  description: string;
  images: string[];
  /** 고리에 거는 상품. 크기(mm)와 무게(g)를 적는다. 크기는 걸리는 점에서 아래 끝까지다. */
  hang?: {
    kind: "charm" | "ring" | "tag";
    width: number;
    length: number;
    grams: number;
    /** `hang.json` 에서 읽을 이름. 비우면 상품의 id 다. */
    place?: string;
    /** 옵션 색을 화면에서 입힌다. `<id>-mask.webp` 와 `<id>-shade.webp` 가 있어야 한다. */
    tint?: boolean;
  };
  /** 옵션마다 값을 모두 곱해 SKU 를 만든다. 비우면 옵션 없는 상품 하나다. */
  options?: Option[];
  /** 옵션 조합마다 값이 다를 때. 값을 `/` 로 잇고, 싼 것부터 적는다. */
  prices?: Record<string, number>;
  /** 품절로 보일 옵션 조합. 값을 `/` 로 잇는다. */
  soldOut?: string[];
  /** 옵션 값에 붙이는 색과 사진. */
  swatches?: { value: string; color?: string; image?: string }[];
  scenes?: { image: string; title: string; text: string }[];
  facts?: [name: string, value: string][];
  table?: { title: string; columns: string[]; rows: string[][] };
};
export type Place = {
  side: number;
  x: number;
  y: number;
  loop?: { x: number; y: number; r: number };
  mark?: { x: number; y: number; size: number };
};
export const hangPlaces: Record<string, Place> = places;

/** 견본 사진의 크기. 종류는 파일 이름의 앞과 끝으로 안다. */
export function pictureSize(file: string): [width: number, height: number] {
  if (file === "wall.webp") return [2400, 1350];
  if (file === "wall-m.webp") return [1080, 1920];
  if (/^banner.+-m\./.test(file)) return [1080, 1350];
  if (file.startsWith("banner")) return [2240, 1260];
  if (file.startsWith("bag")) return [1200, 1500];
  return [1000, 1000];
}

export const categories: { id: string; name: string; image?: string }[] = [
  { id: "glass", name: "유리" },
  { id: "leather", name: "가죽" },
  { id: "metal", name: "금속" },
  { id: "cord", name: "끈" },
  { id: "ring", name: "고리와 이름표" },
];

const facts = (material?: string): SampleItem["facts"] => [
  ...(material ? [["주요 소재", material] as [string, string]] : []),
  ["사용 연령", "14세 이상"],
];
export const detailNotice =
  "14세 이상용입니다. 어린이와 반려동물이 작은 부품을 삼키지 않도록 주의해 주세요. 금속 알레르기가 있다면 사용 전 소재를 확인해 주세요.";

const METAL = {
  image: "material-metal.webp",
  title: "금속 참과 고리 관리법",
  text: "손이 자주 닿는 모서리부터 광택이 납니다. 물에 젖으면 마른 천으로 닦아 주세요.",
};
const GLASS = {
  image: "material-glass.webp",
  title: "유리 참 취급 시 주의사항",
  text: "단단한 바닥에 떨어뜨리면 유리가 깨질 수 있습니다.",
};

/** 유리와 끈은 사진 한 장에 색을 입힌다. 색을 더하면 옵션도 같은 이름으로 생긴다. */
const inColors = (colors: Record<string, string>) => ({
  options: [{ name: "색", values: Object.keys(colors) }],
  swatches: Object.entries(colors).map(([value, color]) => ({ value, color })),
});
const charm = (
  item: Omit<SampleItem, "images" | "hang" | "facts"> & {
    size: [width: number, length: number, grams: number];
  },
): SampleItem => {
  const { size, ...rest } = item;
  const [width, length, grams] = size;
  return {
    ...rest,
    images: [`${item.id}.webp`],
    hang: {
      kind: "charm",
      width,
      length,
      grams,
      tint: Boolean(item.options),
    },
    facts: facts(categories.find(({ id }) => id === item.category)?.name),
  };
};

/** 목록과 벽에 놓이는 순서다. */
export const items: SampleItem[] = [
  charm({
    id: "glass-drop",
    name: "유리 물방울",
    label: "Drop",
    category: "glass",
    price: 16000,
    size: [25, 46, 18],
    description:
      "아래쪽이 두꺼운 유리 참입니다. 호박, 물빛, 이끼 세 가지 색 중에서 고를 수 있습니다.",
    ...inColors({ 호박: "#c96f1a", 물빛: "#6fa9bb", 이끼: "#6f7a34" }),
    scenes: [GLASS],
  }),
  charm({
    id: "spoon",
    name: "작은 숟가락",
    label: "Spoon",
    category: "metal",
    price: 15000,
    size: [17, 68, 12],
    description:
      "길이 68mm의 작은 금속 숟가락. 다른 참에 닿으면 가느다란 소리가 납니다.",
    scenes: [METAL],
  }),
  charm({
    id: "leather-horse",
    name: "가죽 말",
    label: "Horse",
    category: "leather",
    price: 24000,
    size: [51, 37, 9],
    description: "가죽 두 장을 맞대고 가장자리를 손바느질한 납작한 참입니다.",
  }),
  charm({
    id: "marble",
    name: "유리구슬",
    label: "Marble",
    category: "glass",
    price: 14000,
    size: [25, 35, 22],
    description: "유리 안의 기포 위치는 구슬마다 다릅니다.",
    ...inColors({ 초록: "#2f7355", 남색: "#28407c" }),
    scenes: [GLASS],
  }),
  charm({
    id: "shell",
    name: "조개",
    label: "Shell",
    category: "metal",
    price: 21000,
    size: [35, 38, 16],
    description: "앞면에 조개 무늬를 낸 금속 참입니다. 뒷면은 오목합니다.",
    scenes: [METAL],
  }),
  charm({
    id: "leather-tassel",
    name: "가죽 술",
    label: "Tassel",
    category: "leather",
    price: 17000,
    size: [18, 76, 8],
    description: "얇게 자른 가죽을 감아 묶은 76mm 길이의 술입니다.",
  }),
  charm({
    id: "glass-pear",
    name: "유리 배",
    label: "Pear",
    category: "glass",
    price: 19000,
    size: [28, 47, 26],
    description: "유리로 만든 배에 금속 꼭지를 달았습니다.",
    ...inColors({ 연두: "#a9b23e", 자두: "#7d2b45" }),
    soldOut: ["자두"],
    scenes: [GLASS],
  }),
  charm({
    id: "leather-key",
    name: "가죽 열쇠",
    label: "Key",
    category: "leather",
    price: 18000,
    size: [25, 62, 7],
    description: "금속 열쇠 사이에서 손끝으로 구별하기 쉬운 가죽 참입니다.",
  }),
  charm({
    id: "bell",
    name: "종",
    label: "Bell",
    category: "metal",
    price: 18000,
    size: [32, 34, 24],
    description: "안쪽의 추를 빼서 흔들어도 종소리가 나지 않습니다.",
    scenes: [METAL],
  }),
  charm({
    id: "knot",
    name: "매듭 끈",
    label: "Knot",
    category: "cord",
    price: 13000,
    size: [30, 53, 6],
    description:
      "굵은 끈을 네 번 감아 엮은 매듭입니다. 무게는 6g으로 참 중 가장 가볍습니다.",
    ...inColors({ 진홍: "#a5242b", 먹: "#2c2a2b", 쪽: "#2d4c74" }),
  }),
  charm({
    id: "whistle",
    name: "호루라기",
    label: "Whistle",
    category: "metal",
    price: 22000,
    size: [12, 48, 20],
    description:
      "불면 소리가 나는 금속 호루라기입니다. 사용 전에 입이 닿는 부분을 닦아 주세요.",
    scenes: [METAL],
  }),
  charm({
    id: "ball-knot",
    name: "공매듭",
    label: "Fist",
    category: "cord",
    price: 13000,
    size: [30, 38, 10],
    description:
      "밧줄 끝에 쓰는 둥근 매듭을 손에 쥐기 좋은 크기로 만들었습니다.",
    ...inColors({ 흰색: "#ece6d8", 벽돌: "#a3472d" }),
  }),
  charm({
    id: "padlock",
    name: "자물쇠",
    label: "Padlock",
    category: "metal",
    price: 23000,
    size: [28, 41, 32],
    description:
      "열리지 않는 장식용 자물쇠입니다. 32g으로 참 중 가장 무겁습니다.",
    scenes: [METAL],
  }),
  charm({
    id: "braid",
    name: "땋은 끈",
    label: "Braid",
    category: "cord",
    price: 12000,
    size: [16, 80, 7],
    description:
      "세 가닥을 땋고 끝을 짧게 풀어 만든 끈입니다. 길이는 80mm, 무게는 7g입니다.",
  }),
  {
    id: "brass-ring",
    name: "황동 고리",
    label: "Ring",
    category: "ring",
    price: 24000,
    description:
      "지름 80mm의 황동 고리입니다. 옆면을 누르면 열리고 손을 놓으면 닫힙니다.",
    images: ["brass-ring.webp"],
    hang: { kind: "ring", width: 80, length: 80, grams: 38 },
    scenes: [METAL],
    facts: facts("황동"),
  },
  {
    id: "small-ring",
    name: "작은 황동 고리",
    label: "Small ring",
    category: "ring",
    price: 17000,
    description: "작은 가방이나 열쇠에 달기 좋은 지름 54mm의 황동 고리입니다.",
    images: ["brass-ring.webp"],
    hang: {
      kind: "ring",
      width: 54,
      length: 54,
      grams: 17,
      place: "small-ring",
    },
    scenes: [METAL],
    facts: facts("황동"),
  },
  {
    id: "brass-tag",
    name: "황동 이름표",
    label: "Tag",
    category: "ring",
    price: 11000,
    description:
      "영문 대문자와 숫자를 조합해 최대 2자까지 새길 수 있습니다. 이름표 가격에 각인비가 포함됩니다.",
    images: ["brass-tag.webp"],
    hang: { kind: "tag", width: 27, length: 43, grams: 14 },
    scenes: [METAL],
    facts: facts("황동"),
  },
];

/** 첫 화면의 벽. 참은 윗줄 여덟, 아랫줄 여섯의 차례로 걸린다. */
export const wall = {
  image: "wall.webp",
  mobileImage: "wall-m.webp",
  items: items
    .filter((item) => item.hang?.kind === "charm")
    .map(({ id }) => id),
};
/** 한 고리에 거는 참의 수와 이름표에 새기는 글자 수. */
export const ring = { max: 5, letters: 2 };

/** 가방 사진 가로에 담긴 실제 길이(mm)와 고리를 거는 점. */
export const bags = [
  { name: "토트백", image: "bag-tote.webp", width: 469, x: 0.345, y: 0.465 },
  {
    name: "숄더백",
    image: "bag-shoulder.webp",
    width: 357,
    x: 0.232,
    y: 0.472,
  },
  { name: "백팩", image: "bag-backpack.webp", width: 412, x: 0.628, y: 0.491 },
];

/** 골라 둔 고리. `상품 id-옵션 차례` 를 왼쪽부터 적는다. */
const setOf = (
  name: string,
  text: string,
  bag: string,
  base: string,
  charms: string[],
  mark?: string,
) => ({
  name,
  text,
  bag,
  ring:
    [`${base}-1`, mark ? "brass-tag-1" : "", ...charms].join(".") +
    (mark ? "~" + mark : ""),
});
export const sets = [
  setOf("바닷가", "조개와 물빛 유리, 흰 매듭", "토트백", "brass-ring", [
    "ball-knot-1",
    "shell-1",
    "glass-drop-2",
    "spoon-1",
  ]),
  setOf(
    "월요일",
    "검은 가죽 술과 종, MO 이름표",
    "숄더백",
    "small-ring",
    ["bell-1", "leather-tassel-1"],
    "MO",
  ),
  setOf("긴 산책", "말, 호루라기, 진홍 매듭", "백팩", "brass-ring", [
    "leather-horse-1",
    "whistle-1",
    "knot-1",
    "marble-1",
  ]),
  setOf("과일 가게", "연두 배와 호박 물방울", "토트백", "brass-ring", [
    "glass-pear-1",
    "braid-1",
    "glass-drop-1",
  ]),
  setOf(
    "빈집",
    "자물쇠와 가죽 열쇠, 07 이름표",
    "숄더백",
    "brass-ring",
    ["padlock-1", "leather-key-1"],
    "07",
  ),
  setOf("밤 버스", "남색 구슬, 쪽빛 매듭", "백팩", "small-ring", [
    "marble-2",
    "knot-3",
    "spoon-1",
  ]),
];

export const banners = [
  {
    image: "banner-wrap.webp",
    mobileImage: "banner-wrap-m.webp",
    alt: "열쇠 봉투에 담아 끈으로 묶은 고리",
    title: "열쇠 봉투 포장",
    text: "고른 순서대로 참을 걸어 종이에 고정한 뒤 봉투에 담아 보냅니다.",
    color: "#4b3a1c",
    href: "/sets",
  },
];

export const sections: { title: string; image?: string; items: string[] }[] =
  [];
