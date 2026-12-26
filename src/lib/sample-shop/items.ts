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

const facts: SampleItem["facts"] = [
  ["소재", "소재를 적어 주세요"],
  ["도금", "도금을 적어 주세요"],
  ["제조국", "제조국을 적어 주세요"],
  ["제조·판매업자", "업체 이름을 적어 주세요"],
  ["사용 연령", "14세 이상"],
];
export const detailNotice =
  "14세 이상이 쓰는 물건이에요. 작은 부품이 있으니 어린이와 반려동물이 삼키지 않게 해 주세요. 금속 알레르기가 있으면 소재를 먼저 확인해 주세요.";

const METAL = {
  image: "material-metal.webp",
  title: "만질수록 달라져요",
  text: "자주 닿는 모서리부터 반들반들해져요. 물에 젖으면 마른 천으로 닦아 주세요.",
};
const GLASS = {
  image: "material-glass.webp",
  title: "빛이 지나가요",
  text: "두꺼운 유리라 해가 들면 가방 위에 색이 비쳐요. 단단한 바닥에 떨어뜨리면 깨질 수 있어요.",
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
    facts,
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
      "떨어지기 바로 전의 물방울. 아래로 갈수록 두꺼워서 걸을 때 묵직하게 흔들려요.",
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
      "설탕 한 숟갈도 못 뜨는 크기예요. 옆에 걸린 참과 부딪히면 가는 소리가 나요.",
    scenes: [METAL],
  }),
  charm({
    id: "leather-horse",
    name: "가죽 말",
    label: "Horse",
    category: "leather",
    price: 24000,
    size: [51, 37, 9],
    description:
      "가죽 두 장을 맞대고 가장자리를 손바느질했어요. 납작해서 옷에 걸리지 않아요.",
  }),
  charm({
    id: "marble",
    name: "유리구슬",
    label: "Marble",
    category: "glass",
    price: 14000,
    size: [25, 35, 22],
    description: "속에 공기 방울이 남은 유리구슬. 방울 자리는 하나하나 달라요.",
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
    description:
      "바닷가에서 주운 것처럼 결이 고르지 않아요. 뒤는 움푹 비었어요.",
    scenes: [METAL],
  }),
  charm({
    id: "leather-tassel",
    name: "가죽 술",
    label: "Tassel",
    category: "leather",
    price: 17000,
    size: [18, 76, 8],
    description:
      "얇게 자른 가죽을 감아 묶었어요. 가장 길어서 가운데에 잘 어울려요.",
  }),
  charm({
    id: "glass-pear",
    name: "유리 배",
    label: "Pear",
    category: "glass",
    price: 19000,
    size: [28, 47, 26],
    description: "한 손에 쏙 들어오는 배 한 알. 꼭지는 금속이에요.",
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
    description:
      "아무 문도 못 여는 열쇠. 진짜 열쇠 사이에 끼워 두면 찾기 쉬워요.",
  }),
  charm({
    id: "bell",
    name: "종",
    label: "Bell",
    category: "metal",
    price: 18000,
    size: [32, 34, 24],
    description: "추를 뺀 종이라 소리는 나지 않아요. 가방 속이 조용해요.",
    scenes: [METAL],
  }),
  charm({
    id: "knot",
    name: "매듭 끈",
    label: "Knot",
    category: "cord",
    price: 13000,
    size: [30, 53, 6],
    description: "굵은 끈을 네 번 돌려 맸어요. 당겨도 풀리지 않아요.",
    ...inColors({ 진홍: "#a5242b", 먹: "#2c2a2b", 쪽: "#2d4c74" }),
  }),
  charm({
    id: "whistle",
    name: "호루라기",
    label: "Whistle",
    category: "metal",
    price: 22000,
    size: [12, 48, 20],
    description: "불면 정말 소리가 나요. 입에 대기 전에 한 번 닦아 주세요.",
    scenes: [METAL],
  }),
  charm({
    id: "ball-knot",
    name: "공매듭",
    label: "Fist",
    category: "cord",
    price: 13000,
    size: [30, 38, 10],
    description: "뱃사람이 밧줄 끝에 달던 둥근 매듭이에요. 손에 쥐기 좋아요.",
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
      "열쇠 구멍만 있고 열리지는 않아요. 벽에서 가장 무거운 참이에요.",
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
      "세 가닥을 땋고 끝을 짧게 풀어 뒀어요. 쓸수록 끝이 부드러워져요.",
  }),
  {
    id: "brass-ring",
    name: "황동 고리",
    label: "Ring",
    category: "ring",
    price: 24000,
    description:
      "주먹만 한 고리. 참 다섯 개를 걸어도 자리가 남아요. 옆을 눌러 열고, 놓으면 닫혀요.",
    images: ["brass-ring.webp"],
    hang: { kind: "ring", width: 80, length: 80, grams: 38 },
    scenes: [METAL],
    facts,
  },
  {
    id: "small-ring",
    name: "작은 황동 고리",
    label: "Small ring",
    category: "ring",
    price: 17000,
    description:
      "작은 가방이나 열쇠에 거는 고리. 참 두세 개를 걸었을 때 가장 예뻐요.",
    images: ["brass-ring.webp"],
    hang: {
      kind: "ring",
      width: 54,
      length: 54,
      grams: 17,
      place: "small-ring",
    },
    scenes: [METAL],
    facts,
  },
  {
    id: "brass-tag",
    name: "황동 이름표",
    label: "Tag",
    category: "ring",
    price: 11000,
    description:
      "영문과 숫자를 두 글자까지 새겨 드려요. 새기는 값은 이름표에 들어 있어요.",
    images: ["brass-tag.webp"],
    hang: { kind: "tag", width: 27, length: 43, grams: 14 },
    scenes: [METAL],
    facts,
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
    "검은 술 하나, 이니셜 하나",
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
    "자물쇠와 못 여는 열쇠",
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
    title: "열쇠 봉투에 담아 보내요",
    text: "걸어 둔 그대로 종이에 끼워 넣어요.",
    color: "#4b3a1c",
    href: "/sets",
  },
];

export const sections: { title: string; image?: string; items: string[] }[] =
  [];
