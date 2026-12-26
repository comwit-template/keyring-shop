import { formatMoney, type CartView, type OrderView } from "@/lib/commerce";
import type { CartAPI } from "@/services/app/api/cart";
import type { CustomerOrdersAPI } from "@/services/app/api/orders";
import type { UserAPI } from "@/services/app/api/user";
import { read, write } from "@/lib/browser-store";
import { checkRing } from "@/lib/ring";
import { sampleData } from "./catalog";

const SHIPPING_FEE = 3000;
const FREE_SHIPPING_FROM = 50000;
const CART = "sample-shop:cart";
const RINGS = "sample-shop:rings";
const ORDERS = "sample-shop:orders";

/** 로그인 없이 쓰는 견본 손님. 장바구니와 주문 화면이 로그인한 손님과 같은 길로 열린다. */
export const sampleUser: UserAPI = {
  getMe: async () => ({
    id: "sample-shopper",
    name: "견본 손님",
    email: "sample@example.com",
    emailVerified: true,
    createdAt: new Date(0),
    updatedAt: new Date(0),
  }),
};

type SavedRing = { key: string; quantity: number };
/** 낱개는 SKU 마다 수량, 완성한 고리는 담은 차례대로. */
const quantities = () => read<Record<string, number>>(CART, {});
const savedRings = () => read<SavedRing[]>(RINGS, []);
const { products, home } = sampleData;

/** 상품을 바꾼 뒤 예전 고리가 남아 있으면 조용히 뺀다. */
const piecesOf = (key: string) => {
  try {
    return checkRing(products, key, home.ring);
  } catch {
    return [];
  }
};
const allSkus = products.flatMap((product) =>
  product.skus.map((sku) => ({ product, sku })),
);
type Entry = (typeof allSkus)[number];

/** 장바구니에 담긴 줄. 고리는 걸린 것마다 한 줄이다. */
const lines = () => [
  ...savedRings().flatMap(({ key, quantity }) =>
    piecesOf(key).map(({ product, sku }) => ({
      product,
      sku,
      quantity,
      ring: key,
    })),
  ),
  ...allSkus
    .map((entry) => ({
      ...entry,
      quantity: quantities()[entry.sku.id] ?? 0,
      ring: "",
    }))
    .filter(({ quantity }) => quantity > 0),
];
/** 같은 SKU 가 낱개와 고리에 나뉘어 있어도 재고는 하나다. */
function checkStock(entries: Entry[], quantity: number, ring: string) {
  if (!Number.isInteger(quantity) || quantity < 0)
    throw new Error("수량을 확인해 주세요.");
  if (!quantity) return;
  const now = lines();
  for (const { sku, product } of entries) {
    const others = now
      .filter((line) => line.sku.id === sku.id && line.ring !== ring)
      .reduce((sum, line) => sum + line.quantity, 0);
    if (quantity + others > sku.available)
      throw new Error(
        sku.available > others
          ? `${product.name}은(는) 장바구니에 모두 ${sku.available}개까지 담을 수 있어요.`
          : `${product.name}의 재고가 부족해요.`,
      );
  }
}

export const sampleCart: CartAPI = {
  async find(): Promise<CartView> {
    const now = lines();
    const items: CartView["items"] = now.map(
      ({ product, sku, quantity, ring }) => ({
        skuId: sku.id,
        ring,
        productId: product.id,
        image:
          product.images.find(
            (image) =>
              image.url ===
              product.detail.swatches.find((swatch) =>
                sku.options.some((option) => option.value === swatch.value),
              )?.image,
          ) ??
          product.images[0] ??
          null,
        name: product.name,
        optionLabel: sku.optionLabel,
        quantity,
        available: sku.available,
        unitPrice: sku.price,
        priceLabel: sku.priceLabel,
        purchasable:
          sku.available >=
          now
            .filter((line) => line.sku.id === sku.id)
            .reduce((sum, line) => sum + line.quantity, 0),
      }),
    );
    const subtotal = items.reduce(
      (sum, line) => sum + line.unitPrice * line.quantity,
      0,
    );
    const shippingFee =
      items.length && subtotal < FREE_SHIPPING_FROM ? SHIPPING_FEE : 0;
    const total = subtotal + shippingFee;
    return {
      items,
      subtotal,
      shippingFee,
      total,
      totalLabel: formatMoney(total),
    };
  },
  async setQuantity(skuId, quantity) {
    const entry = allSkus.find(({ sku }) => sku.id === skuId);
    if (!entry) throw new Error("수량을 확인해 주세요.");
    checkStock([entry], quantity, "");
    const { [skuId]: _previous, ...rest } = quantities();
    write(CART, quantity ? { ...rest, [skuId]: quantity } : rest);
  },
  async setRing(key, quantity) {
    if (quantity)
      checkStock(checkRing(products, key, home.ring), quantity, key);
    const rings = savedRings();
    if (!quantity)
      write(
        RINGS,
        rings.filter((ring) => ring.key !== key),
      );
    else if (rings.some((ring) => ring.key === key))
      write(
        RINGS,
        rings.map((ring) => (ring.key === key ? { key, quantity } : ring)),
      );
    else write(RINGS, [...rings, { key, quantity }]);
  },
};

const savedOrders = () => read<OrderView[]>(ORDERS, []);

/** 결제와 배송이 없는 주문. 최근 10건만 이 브라우저에 남긴다. */
export const sampleOrders: CustomerOrdersAPI & {
  place(): Promise<string>;
} = {
  async findAll(_filter, { page, limit }) {
    const orders = savedOrders();
    return {
      items: orders.slice((page - 1) * limit, page * limit),
      page,
      limit,
      total: orders.length,
      totalPages: Math.ceil(orders.length / limit),
    };
  },
  async find(id) {
    const order = savedOrders().find((entry) => entry.id === id);
    if (!order) throw new Error("주문을 찾을 수 없어요.");
    return order;
  },
  async cancel(id) {
    write(
      ORDERS,
      savedOrders().filter((order) => order.id !== id),
    );
  },
  async place() {
    const cart = await sampleCart.find();
    if (!cart.items.length || cart.items.some((line) => !line.purchasable))
      throw new Error("장바구니를 확인해 주세요.");
    const now = new Date();
    const id = `sample-${now.getTime()}`;
    const order: OrderView = {
      id,
      number: `견본-${String(now.getTime()).slice(-6)}`,
      customerEmail: "",
      status: "sample",
      statusLabel: "체험 주문",
      paymentStatus: "sample",
      paymentLabel: "결제 없음",
      fulfillmentStatus: "sample",
      fulfillmentLabel: "배송 없음",
      total: cart.total,
      totalLabel: cart.totalLabel,
      createdLabel: now.toLocaleDateString("ko-KR", {
        month: "long",
        day: "numeric",
      }),
      expiresLabel: "",
      subtotalLabel: formatMoney(cart.subtotal),
      shippingFee: cart.shippingFee,
      shippingLabel: formatMoney(cart.shippingFee),
      address: {
        name: "",
        phone: "",
        postalCode: "",
        address: "체험 주문은 배송하지 않습니다.",
        detail: "",
        memo: "",
      },
      items: cart.items.map((line) => ({
        id: line.ring + line.skuId,
        skuId: line.skuId,
        ring: line.ring,
        name: line.name,
        skuCode: line.skuId,
        optionLabel: line.optionLabel,
        unitPrice: line.unitPrice,
        priceLabel: line.priceLabel,
        quantity: line.quantity,
        refundedQuantity: 0,
        refundableQuantity: 0,
        image: line.image,
      })),
      payment: null,
      refunds: [],
      shipment: null,
      history: [],
    };
    write(ORDERS, [order, ...savedOrders()].slice(0, 10));
    write(CART, {});
    write(RINGS, []);
    return id;
  },
};
