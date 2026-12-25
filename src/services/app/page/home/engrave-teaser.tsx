"use client";
import Link from "next/link";
import type { CSSProperties } from "react";
import { formatMoney, type ProductView } from "@/lib/commerce";
import { Button } from "@/lib/components/ui/button";
import { defaultSku, findPiece } from "@/lib/ring";
import { hookStyle, Nail, PiecePhoto } from "@/services/app/_components/piece";

const COUNT = ["", "한", "두", "세", "네", "다섯", "여섯"];

/** 크게 건 이름표. 새긴 글자는 예시다. */
export function EngraveTeaser({
  tag,
  letters,
}: {
  tag: ProductView;
  letters: number;
}) {
  const piece = findPiece([tag], defaultSku(tag)?.code ?? "", "tag");
  if (!piece) return null;
  return (
    <section className="sk-engrave-teaser">
      <div
        className="sk-engrave-show"
        style={{ "--tall": piece.hang.length + 8 } as CSSProperties}
      >
        <span className="sk-hang-point">
          <Nail />
          <span className="sk-hook" style={hookStyle(piece)}>
            <PiecePhoto piece={piece} mark={"SK".slice(0, letters)} />
          </span>
        </span>
      </div>
      <div>
        <h2>{COUNT[letters]} 글자면 충분해요</h2>
        <p>
          {tag.name}에 영문과 숫자를 {letters}자까지 새겨 고리에 함께 걸어요.{" "}
          {formatMoney(piece.sku.price)}.
        </p>
        <Button size="lg" asChild>
          <Link href="/engrave">이니셜 새기기</Link>
        </Button>
      </div>
    </section>
  );
}
