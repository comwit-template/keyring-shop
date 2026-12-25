/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import TopLevelLayout from "@/app/(app)/(top-level)/layout";
import { sampleData } from "@/lib/sample-shop";
import Engrave from "@/services/app/page/engrave";
import { sampleStore } from "../fixtures";

const { letters } = sampleData.home.ring;
const meta = {
  title: "쇼핑몰/이니셜 새기기",
  parameters: {
    nextjs: { navigation: { pathname: "/engrave" } },
    apiMock: { data: sampleStore },
  },
  render: () => (
    <TopLevelLayout>
      <Engrave />
    </TopLevelLayout>
  ),
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Sample: Story = {
  name: "글자 새기기",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = await canvas.findByLabelText(/새길 글자/);
    await userEvent.clear(input);
    await expect(
      canvas.getByRole("button", { name: "내 고리에 걸기" }),
    ).toBeDisabled();
    // 소문자는 대문자로, 새길 수 없는 글자는 빠진다.
    await userEvent.type(input, "가a-b1c2d3");
    await expect(input).toHaveValue("AB1C2D3".slice(0, letters));
    await expect(
      canvas.getByRole("button", { name: "내 고리에 걸기" }),
    ).toBeEnabled();
  },
};
export const Empty: Story = {
  name: "이름표 상품 없음",
  parameters: { apiMock: { mode: "empty" } },
};
