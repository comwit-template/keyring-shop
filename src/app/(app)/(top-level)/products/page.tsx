import { buildMetadata } from "@/lib/seo";
import Products from "@/services/app/page/products";

export const metadata = buildMetadata({
  title: "전체 상품",
  description: "유리, 가죽, 금속, 끈으로 만든 참과 황동 고리를 골라 보세요.",
  path: "/products",
});

export default function Page() {
  return <Products />;
}
