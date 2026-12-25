"use client";
import { X } from "lucide-react";
import { ALL_PRODUCTS } from "@/lib/ring";
import { Button } from "@/lib/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/lib/components/ui/select";
import { useAdminCatalog } from "@/services/admin/state/catalog";

const NONE = "none";
/** 카테고리나 상품 하나를 고른다. 고르지 않은 칸은 빈 값으로 저장한다. */
export function Pick({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { id: string; name: string }[];
  onChange(id: string): void;
}) {
  return (
    <div className="space-y-1">
      <p className="text-body-sm text-soft-foreground" aria-hidden="true">
        {label}
      </p>
      <Select
        value={options.some(({ id }) => id === value) ? value : NONE}
        onValueChange={(next) => onChange(next === NONE ? "" : next)}
      >
        <SelectTrigger aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>고르지 않음</SelectItem>
          {options.map(({ id, name }) => (
            <SelectItem key={id} value={id}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/** 상품을 고른 순서대로 정해진 수까지 담는다. */
export function ProductPicks({
  label,
  max,
  value,
  onChange,
}: {
  label: string;
  max: number;
  value: string[];
  onChange(ids: string[]): void;
}) {
  const products = useAdminCatalog((s) => s.list.load(ALL_PRODUCTS)).data.items;
  const left = products.filter(({ id }) => !value.includes(id));
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {value.map((id) => {
          const name = products.find((product) => product.id === id)?.name;
          return (
            <Button
              key={id}
              type="button"
              size="sm"
              variant="outline"
              aria-label={`${name ?? "없는 상품"} 빼기`}
              onClick={() => onChange(value.filter((item) => item !== id))}
            >
              {name ?? "없는 상품"}
              <X />
            </Button>
          );
        })}
      </div>
      {value.length < max && (
        <Pick
          label={`${label} 추가 (${value.length}/${max})`}
          value=""
          options={left}
          onChange={(id) => id && onChange([...value, id])}
        />
      )}
    </div>
  );
}
