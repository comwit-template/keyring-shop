"use client";
import type { CSSProperties } from "react";
import type { Bag } from "@/lib/storefront";
import type { RingView } from "@/lib/ring";
import { cn } from "@/lib/utils/cn";
import { RingFigure } from "./piece";

/** 가방에 단 모습. 사진 가로에 담긴 실제 길이로 비율을 잡아, 고리와 참이 정말 그 크기로 보인다. */
export function BagView({
  bag,
  view,
  eager,
  className,
  label,
}: {
  bag: Bag;
  view: RingView;
  eager?: boolean;
  className?: string;
  label?: string;
}) {
  return (
    <div
      className={cn("sk-bag", className)}
      role={label ? "img" : undefined}
      aria-label={label}
    >
      <img
        src={bag.image.url}
        width={bag.image.width}
        height={bag.image.height}
        alt=""
        loading={eager ? "eager" : "lazy"}
      />
      <div
        className="sk-bag-hook"
        style={
          {
            left: `${bag.x * 100}%`,
            top: `${bag.y * 100}%`,
            "--mm": `calc(100cqw / ${bag.width})`,
          } as CSSProperties
        }
      >
        <RingFigure view={view} />
      </div>
    </div>
  );
}
