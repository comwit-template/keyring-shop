import { buildMetadata } from "@/lib/seo";
import { storefrontText as text } from "@/lib/ui-text";
import Sets from "@/services/app/page/sets";

export const metadata = buildMetadata({
  title: text.pages.sets,
  description:
    "골라 둔 고리를 그대로 담거나, 참을 바꿔서 내 것으로 고쳐 담아요.",
  path: "/sets",
});

export default function Page() {
  return <Sets />;
}
