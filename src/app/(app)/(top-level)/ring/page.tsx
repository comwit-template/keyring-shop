import { buildMetadata } from "@/lib/seo";
import { storefrontText as text } from "@/lib/ui-text";
import Ring from "@/services/app/page/ring";

export const metadata = buildMetadata({
  title: text.pages.ring,
  description:
    "참을 고리에 걸고 순서를 바꾸고, 무게와 가방에 단 크기를 본 다음 한 묶음으로 담아요.",
  path: "/ring",
});

export default function Page() {
  return <Ring />;
}
