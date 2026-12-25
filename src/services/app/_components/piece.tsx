"use client";
import type { CSSProperties, ReactNode } from "react";
import { tintOf, type Piece, type RingView, ringSpots } from "@/lib/ring";
import { cn } from "@/lib/utils/cn";

/** `--mm` 은 1mm 를 그리는 길이다. 화면이 정하고, 그 안의 모든 참이 같은 비율로 그려진다. */
export const mm = (value: number) => `calc(var(--mm) * ${+value.toFixed(3)})`;

/** 바탕을 지운 사진 한 장. 색을 고르는 참은 물들인 면 위에 그늘과 빛을 얹는다. */
export function PiecePhoto({
  piece,
  mark,
  thumb,
  eager,
  className,
  style,
}: {
  piece: Piece;
  /** 이름표에 새긴 글자. */
  mark?: string;
  /** 작게 보일 때만 480px 사진을 쓴다. */
  thumb?: boolean;
  eager?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const { hang, product } = piece;
  const color = tintOf(piece);
  const image = (color && hang.tint?.shade) || product.images[0];
  const src = (asset: typeof image) => (thumb && asset.thumb) || asset.url;
  return (
    <span
      className={cn("sk-photo", className)}
      style={{ width: mm(hang.side), ...style }}
      aria-hidden="true"
    >
      {color && hang.tint && (
        <i
          style={
            {
              backgroundColor: color,
              "--mask": `url("${src(hang.tint.mask)}")`,
            } as CSSProperties
          }
        />
      )}
      <img
        src={src(image)}
        width={image.width}
        height={image.height}
        alt=""
        draggable={false}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
      />
      {mark && hang.mark && (
        <b
          className="sk-mark"
          style={{
            left: `${hang.mark.x * 100}%`,
            top: `${hang.mark.y * 100}%`,
            fontSize: mm(
              hang.side *
                hang.mark.size *
                (mark.length > 2 ? 2 / mark.length : 1),
            ),
          }}
        >
          {mark}
        </b>
      )}
    </span>
  );
}

/** 걸리는 점이 부모의 왼쪽 위(0, 0)에 오도록 옮긴 참. */
export const hookStyle = ({ hang }: Piece): CSSProperties => ({
  marginLeft: mm(-hang.x * hang.side),
  marginTop: mm(-hang.y * hang.side),
  transformOrigin: `${hang.x * 100}% ${hang.y * 100}%`,
});

/**
 * 고리와 거기 걸린 것. 걸리는 점이 부모의 왼쪽 위에 오니 못이나 가방의 고리 자리에 그대로 놓는다.
 * `renderHung` 을 주면 참 하나하나를 누르고 끌 수 있는 것으로 바꿔 그린다.
 */
export function RingFigure({
  view,
  renderHung,
  children,
  eager,
  thumb,
  className,
}: {
  view: RingView;
  renderHung?(piece: Piece, index: number, photo: ReactNode): ReactNode;
  children?: ReactNode;
  eager?: boolean;
  thumb?: boolean;
  className?: string;
}) {
  const { base, charms, tag, pick } = view;
  if (!base) return null;
  const hung = tag ? [...charms, tag] : charms;
  const spots = ringSpots(base.hang, hung.length);
  // 참의 작은 고리가 큰 고리에 꿰인 것처럼, 겹치는 오른쪽 한 점만 큰 고리를 다시 앞에 그린다.
  const over = spots
    .map(({ x, y }) => {
      const spot = `${mm(x + 2.7)} ${mm(y)}`;
      return `radial-gradient(circle at ${spot}, #000 ${mm(1.9)}, transparent ${mm(2.2)})`;
    })
    .join(", ");
  return (
    <div
      className={cn("sk-ring", className)}
      style={{ width: mm(base.hang.side), ...hookStyle(base) }}
    >
      <PiecePhoto piece={base} eager={eager} thumb={thumb} />
      {hung.map((piece, i) => {
        const photo = (
          <PiecePhoto
            piece={piece}
            mark={piece === tag ? pick.mark : undefined}
            eager={eager}
            thumb={thumb}
          />
        );
        return (
          <div
            key={piece.product.id}
            className="sk-hung"
            style={{
              left: mm(spots[i].x),
              top: mm(spots[i].y),
              // 새긴 글자가 옆 참에 가리지 않게 이름표는 맨 앞에 온다.
              zIndex: piece === tag ? 19 : spots[i].z + 1,
              rotate: `${spots[i].turn.toFixed(2)}deg`,
            }}
          >
            <div className="sk-hook" style={hookStyle(piece)}>
              {renderHung ? renderHung(piece, i, photo) : photo}
            </div>
          </div>
        );
      })}
      {over && (
        <PiecePhoto
          piece={base}
          thumb={thumb}
          className="sk-ring-over"
          style={{ maskImage: over, WebkitMaskImage: over }}
        />
      )}
      {children}
    </div>
  );
}

/** 못. 걸리는 점이 부모의 왼쪽 위에 온다. */
export const Nail = () => (
  <img
    className="sk-nail"
    src="/brand/nail.webp"
    width={160}
    height={160}
    alt=""
    draggable={false}
  />
);
/** 황동 이름표에 새긴 가게 이름. */
export function BrandPlate({ children }: { children: ReactNode }) {
  return (
    <span className="sk-plate">
      <img
        src="/brand/plate.webp"
        width={1200}
        height={372}
        alt=""
        draggable={false}
      />
      <span>{children}</span>
    </span>
  );
}
