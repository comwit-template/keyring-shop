/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import TopLevelLayout from "@/app/(app)/(top-level)/layout";
import { parseRing, resolveRing } from "@/lib/ring";
import { sampleData } from "@/lib/sample-shop";
import Ring from "@/services/app/page/ring";
import { sampleStore } from "../fixtures";

const { home, products } = sampleData;
const [first] = home.sets;
const view = resolveRing(products, parseRing(first?.ring ?? ""), home.ring);
const at = (query: Record<string, string>) => ({
  nextjs: { navigation: { pathname: "/ring", query } },
  apiMock: { data: sampleStore },
});
const meta = {
  title: "쇼핑몰/내 고리",
  render: () => (
    <TopLevelLayout>
      <Ring />
    </TopLevelLayout>
  ),
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Sent: Story = {
  name: "주소로 받은 고리",
  parameters: at({ r: first?.ring ?? "" }),
  play: async ({ canvasElement }) => {
    const zone = within(
      await within(canvasElement).findByRole("group", { name: "내 고리" }),
    );
    // 걸린 참마다 단추가 하나씩 있고, 몇 번째인지 읽어 준다.
    await expect(zone.getAllByRole("button")).toHaveLength(
      view.charms.length + (view.tag ? 1 : 0),
    );
    await expect(
      zone.getByRole("button", {
        name: new RegExp(`${view.charms[0].product.name}.*1번째`),
      }),
    ).toBeVisible();
  },
};
export const OnBag: Story = {
  name: "가방에 단 모습",
  parameters: at({ r: first?.ring ?? "", bag: home.bags[0]?.name ?? "" }),
};
export const Hang: Story = {
  name: "참 걸고 내리기",
  parameters: at({}),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const { name } = view.charms[0].product;
    const nails = within(await canvas.findByRole("list", { name: "참" }));
    const nail = nails.getByRole("button", { name: new RegExp(`^${name} `) });
    if (nail.getAttribute("aria-pressed") === "true")
      await userEvent.click(nail);
    await userEvent.click(nail);
    await waitFor(() => expect(nail).toHaveAttribute("aria-pressed", "true"));
    await userEvent.click(nail);
    await waitFor(() => expect(nail).toHaveAttribute("aria-pressed", "false"));
  },
};
export const Empty: Story = {
  name: "등록 콘텐츠 없음",
  parameters: { ...at({}), apiMock: { mode: "empty" } },
};
