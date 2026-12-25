"use client";
import { Checkbox } from "@/lib/components/ui/checkbox";
import { storefrontText as text } from "@/lib/ui-text";

/** 새긴 상품은 돌려받지 않는다는 것을 주문하기 전에 따로 확인받는다. */
export const EngraveAgree = ({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange(checked: boolean): void;
}) => (
  <label className="sk-agree">
    <Checkbox
      checked={checked}
      onCheckedChange={(value) => onChange(value === true)}
    />
    {text.engraveAgree}
  </label>
);
