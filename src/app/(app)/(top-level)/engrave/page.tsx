import { buildMetadata } from "@/lib/seo";
import { storefrontText as text } from "@/lib/ui-text";
import Engrave from "@/services/app/page/engrave";

export const metadata = buildMetadata({
  title: text.pages.engrave,
  description: "황동 이름표에 이니셜을 새겨 고리에 함께 걸어요.",
  path: "/engrave",
});

export default function Page() {
  return <Engrave />;
}
