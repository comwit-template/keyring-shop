"use client";
import type { CSSProperties } from "react";
import type { Piece } from "@/lib/ring";
import {
  hookStyle,
  mm,
  Nail,
  PiecePhoto,
} from "@/services/app/_components/piece";

/** 크게 건 상품과 실제 크기를 재는 눈금. */
export function CharmShow({ piece }: { piece: Piece }) {
  const { hang } = piece;
  const { width, length, kind } = hang;
  const ring = kind === "ring";
  // 고리는 못에 안쪽이 걸리니 눈금을 사진의 바깥 둘레에서 잰다.
  const loop = hang.loop ?? { x: 0.5, y: 0.5, r: 0.45 };
  const top = ring ? (loop.y - hang.y) * hang.side - length / 2 : 0;
  // 말처럼 가운데가 아닌 데를 거는 참은 눈금을 사진 가운데로 옮긴다.
  const middle = (0.5 - hang.x) * hang.side;
  return (
    <div
      className="sk-show"
      role="img"
      aria-label={`${piece.product.name}. 가로 ${width}mm, 세로 ${length}mm.`}
      style={
        {
          // 오른쪽 눈금의 글까지 들어오는 가장 큰 비율.
          "--mm": `min(calc((50cqw - 72px) / ${width / 2 + 8}), calc(70cqh / ${length + 6}))`,
        } as CSSProperties
      }
    >
      <span className="sk-hang-point">
        <Nail />
        <span className="sk-hook" style={hookStyle(piece)}>
          <PiecePhoto piece={piece} eager />
        </span>
        <span
          className="sk-rule sk-rule-y"
          style={{ left: mm(middle + width / 2 + 7), top: mm(top), height: mm(length) }}
        >
          <b>{length}mm</b>
        </span>
        <span
          className="sk-rule sk-rule-x"
          style={{
            left: mm(middle - width / 2),
            top: mm(top + length + 5),
            width: mm(width),
          }}
        >
          <b>{width}mm</b>
        </span>
      </span>
    </div>
  );
}
