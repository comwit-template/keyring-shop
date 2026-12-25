import {
  formatMoney,
  formatOptions,
  formatPriceRange,
  type CategoryView,
  type Hang,
  type ProductView,
  type SkuOption,
} from "@/lib/commerce";
import type { ImageAsset } from "@/lib/image";
import { shopInfo } from "@/lib/shop-info";
import type { StorefrontView } from "@/lib/storefront";
import type { CatalogAPI } from "@/services/app/api/catalog";
import type { StorefrontAPI } from "@/services/app/api/storefront";
import {
  bags,
  banners,
  categories as groups,
  detailNotice,
  hangPlaces,
  items,
  pictureSize,
  ring,
  sections,
  sets,
  wall,
  type SampleItem,
} from "./items";

const STOCK = 20;
const address = (file: string) => `/sample/${file}`;
function picture(file: string): ImageAsset {
  const [width, height] = pictureSize(file);
  return { url: address(file), width, height };
}

/** 상품 사진에는 목록에서 쓰는 480px 사진(`-s.webp`)이 함께 있다. */
const productPicture = (file: string): ImageAsset => ({
  ...picture(file),
  thumb: address(file.replace(/\.webp$/, "-s.webp")),
});

const categories: CategoryView[] = groups.map(({ id, name, image }) => ({
  id,
  slug: id,
  name,
  image: image ? picture(image) : null,
}));

/** 옵션마다 값을 모두 곱한다. 옵션이 없으면 빈 조합 하나다. */
const combine = (options: SampleItem["options"] = []) =>
  options.reduce<SkuOption[][]>(
    (rows, { name, values }) =>
      rows.flatMap((row) => values.map((value) => [...row, { name, value }])),
    [[]],
  );

function hangOf({ id, hang }: SampleItem): Hang | null {
  if (!hang) return null;
  const { place = id, tint, ...size } = hang;
  return {
    ...size,
    ...hangPlaces[place],
    ...(tint
      ? {
          tint: {
            mask: productPicture(`${id}-mask.webp`),
            shade: productPicture(`${id}-shade.webp`),
          },
        }
      : {}),
  };
}

const products: ProductView[] = items.map((item) => {
  const skus = combine(item.options).map((options, index, { length }) => {
    // DB 는 코드의 글자 순서로 돌려준다. 열 개가 넘으면 자릿수를 맞춰야 순서가 같다.
    const code = `${item.id}-${String(index + 1).padStart(String(length).length, "0")}`;
    const key = options.map((option) => option.value).join("/");
    const price = item.prices?.[key] ?? item.price;
    const available = item.soldOut?.includes(key) ? 0 : STOCK;
    return {
      id: code,
      code,
      options,
      optionLabel: formatOptions(options),
      price,
      priceLabel: formatMoney(price),
      onHand: available,
      reserved: 0,
      available,
      active: true,
    };
  });
  return {
    id: item.id,
    slug: item.id,
    name: item.name,
    description: item.description,
    categoryId: item.category || null,
    status: "active",
    statusLabel: "판매 중",
    images: item.images.map(productPicture),
    detail: {
      label: item.label ?? "",
      hang: hangOf(item),
      scenes: (item.scenes ?? []).map((scene) => ({
        ...scene,
        image: picture(scene.image),
      })),
      swatches: (item.swatches ?? []).map(({ image, ...swatch }) => ({
        ...swatch,
        ...(image ? { image: address(image) } : {}),
      })),
      facts: (item.facts ?? []).map(([name, value]) => ({
        name,
        value,
      })),
      table: item.table ?? { title: "", columns: [], rows: [] },
      notice: detailNotice,
    },
    skus,
    priceLabel: formatPriceRange(skus.map((sku) => sku.price)),
    createdLabel: "",
  };
});
const productById = new Map(products.map((product) => [product.id, product]));

const home: StorefrontView = {
  name: shopInfo.name,
  categories,
  wall: {
    image: picture(wall.image),
    mobileImage: picture(wall.mobileImage),
    productIds: wall.items,
  },
  ring,
  bags: bags.map(({ image, ...bag }) => ({ ...bag, image: picture(image) })),
  sets,
  banners: banners.map(({ image, mobileImage, ...banner }) => ({
    ...banner,
    image: picture(image),
    mobileImage: picture(mobileImage),
    enabled: true,
  })),
  collections: sections.map(({ title, image, items }) => ({
    title,
    ...(image ? { image: picture(image) } : {}),
    products: items.flatMap((id) => productById.get(id) ?? []),
  })),
};

/** 화면, 테스트, 스토리, `pnpm seed:catalog` 가 함께 쓰는 견본 내용. */
export const sampleData = { products, categories, home };

export const sampleStorefront: StorefrontAPI = {
  find: async () => structuredClone(home),
};

const compact = (text: string) =>
  text.normalize("NFC").replaceAll(/\s/g, "").toLowerCase();

export const sampleCatalog: CatalogAPI = {
  find: async (id) => structuredClone(productById.get(id) ?? null),
  categories: async () => structuredClone(categories),
  async findAll(filter, { page, limit }) {
    const search = compact(filter.search);
    const found = products.filter(
      (product) =>
        (!filter.categoryId || product.categoryId === filter.categoryId) &&
        compact(product.name + product.detail.label).includes(search),
    );
    return {
      items: structuredClone(found.slice((page - 1) * limit, page * limit)),
      page,
      limit,
      total: found.length,
      totalPages: Math.ceil(found.length / limit),
    };
  },
};
