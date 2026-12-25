"use client";
import type { ImageAsset } from "@/lib/image";
import { cn } from "@/lib/utils/cn";

/** 장바구니와 주문에 작게 나오는 상품 사진. */
export function Shot({
  image,
  className,
}: {
  image: ImageAsset | null | undefined;
  className?: string;
}) {
  return (
    <span className={cn("sk-shot", className)} aria-hidden="true">
      {image && (
        <img
          src={image.thumb ?? image.url}
          width={image.width}
          height={image.height}
          alt=""
          loading="lazy"
          decoding="async"
        />
      )}
    </span>
  );
}
