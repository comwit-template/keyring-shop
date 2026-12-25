import { z } from "zod";
import type { ImageAsset } from "@/lib/image";
import {
  imageSchema,
  entityId,
  type ProductView,
  type CategoryView,
} from "@/lib/commerce";
// Keep links inside this shop; reject protocol-relative and script URLs.
export const storefrontHref = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) => /^\/(?!\/)/.test(value) && !/[\\\u0000-\u0020]/.test(value),
    "쇼핑몰 내부 주소를 입력해주세요.",
  );
const hexColor = z.string().regex(/^#[0-9a-f]{6}$/i);
const spot = z.number().min(0).max(1);
/** 완성품과 가방은 상품 번호가 아니라 SKU 코드와 이름으로 잇는다. */
const ringLine = z
  .string()
  .trim()
  .max(500)
  .regex(
    /^[A-Za-z0-9_.-]*(~[A-Z0-9]*)?$/,
    "고리 주소의 r= 뒤를 붙여 넣어 주세요.",
  );
const ringSchema = z.object({
  /** 한 고리에 거는 참의 수. */
  max: z.number().int().min(1).max(8).default(5),
  /** 이름표에 새기는 글자 수. */
  letters: z.number().int().min(1).max(6).default(2),
});
export const storefrontSchema = z.object({
  /** 첫 화면의 열쇠집 벽. 비우면 벽 색만 나온다. */
  wall: z
    .object({
      image: imageSchema.optional(),
      /** 휴대폰에서 보여 줄 세로 사진. 비우면 가로 사진을 쓴다. */
      mobileImage: imageSchema.optional(),
      /** 못에 거는 참. 놓인 순서로 건다. 비우면 참을 등록순으로 건다. */
      productIds: z.array(entityId).max(14).default([]),
    })
    .default({ productIds: [] }),
  ring: ringSchema.default({ max: 5, letters: 2 }),
  /** 고리를 달아 보는 가방. 사진 가로에 담긴 실제 길이를 알아야 크기가 맞는다. */
  bags: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(20),
        image: imageSchema,
        /** 사진 가로에 담긴 실제 길이(mm). */
        width: z.number().min(50).max(3000),
        /** 고리를 거는 점. 사진의 가로와 세로를 1로 본다. */
        x: spot,
        y: spot,
      }),
    )
    .max(8)
    .default([]),
  /** 골라 둔 고리. 벽의 참 사진을 그대로 써서 가방 위에 그린다. */
  sets: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(30),
        text: z.string().trim().max(80).default(""),
        ring: ringLine,
        bag: z.string().trim().max(20).default(""),
      }),
    )
    .max(12)
    .default([]),
  banners: z
    .array(
      z.object({
        image: imageSchema,
        /** 휴대폰에서 보여 줄 세로 사진(4:5). 비우면 가로 사진을 쓴다. */
        mobileImage: imageSchema.optional(),
        alt: z.string().trim().min(1).max(160),
        href: storefrontHref,
        enabled: z.boolean(),
        title: z.string().trim().max(40).optional(),
        text: z.string().trim().max(80).optional(),
        /** 사진이 뜨기 전에 보이는 색. */
        color: hexColor.optional(),
      }),
    )
    .max(12)
    .default([]),
  collections: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(80),
        productIds: z.array(entityId).max(24),
        /** 상품과 함께 놓는 큰 사진. 비우면 상품만 나온다. */
        image: imageSchema.optional(),
      }),
    )
    .max(24)
    .default([]),
});
export type StorefrontInput = z.infer<typeof storefrontSchema>;
export type Bag = StorefrontInput["bags"][number];
export type RingSet = StorefrontInput["sets"][number];
export type StorefrontView = {
  name: string;
  wall: StorefrontInput["wall"];
  ring: StorefrontInput["ring"];
  bags: Bag[];
  sets: RingSet[];
  banners: StorefrontInput["banners"];
  collections: {
    title: string;
    image?: ImageAsset;
    products: ProductView[];
  }[];
  categories: CategoryView[];
};
export const emptyStorefront = (): StorefrontInput =>
  storefrontSchema.parse({});
