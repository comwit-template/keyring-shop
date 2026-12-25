"use client";
import Link from "next/link";
import { X } from "lucide-react";
import { formatMoney, type ProductView } from "@/lib/commerce";
import { Button } from "@/lib/components/ui/button";
import { Input } from "@/lib/components/ui/input";
import {
  cleanMark,
  defaultSku,
  dropCharm,
  hangCharm,
  isOpen,
  productsOf,
  type Piece,
  type RingLimits,
  type RingPick,
  type RingView,
} from "@/lib/ring";
import { PieceThumb } from "@/services/app/_components/piece-thumb";

/** 걸린 것을 글로 적은 목록. 색, 고리, 이니셜을 여기서 바꾼다. */
export function RingParts({
  view,
  products,
  limits,
  onPick,
}: {
  view: RingView;
  products: ProductView[];
  limits: RingLimits;
  onPick(pick: RingPick): void;
}) {
  const { pick } = view;
  const [tagProduct] = productsOf(products, "tag");
  const tagSku = tagProduct && defaultSku(tagProduct);
  return (
    <div className="sk-parts">
      <section>
        <h2>고리</h2>
        <div role="group" aria-label="고리 크기" className="sk-choices">
          {productsOf(products, "ring").map((product) => {
            const sku = defaultSku(product);
            if (!sku) return null;
            return (
              <Button
                key={product.id}
                variant="plain"
                size="none"
                aria-pressed={view.base?.product.id === product.id}
                disabled={!isOpen(sku)}
                onClick={() => onPick({ ...pick, base: sku.code })}
              >
                <span>{product.name}</span>
                <small>
                  지름 {product.detail.hang?.width}mm ·{" "}
                  {isOpen(sku) ? formatMoney(sku.price) : "품절"}
                </small>
              </Button>
            );
          })}
        </div>
      </section>

      {view.charms.length > 0 && (
        <section>
          <h2>참</h2>
          <ul className="sk-part-list">
            {view.charms.map((piece) => (
              <li key={piece.product.id}>
                <PieceThumb piece={piece} />
                <div>
                  <Link href={`/products/${piece.product.id}`}>
                    {piece.product.name}
                  </Link>
                  <Colors
                    piece={piece}
                    onChange={(code) =>
                      onPick(hangCharm(products, pick, code, limits.max))
                    }
                  />
                </div>
                <span>
                  {isOpen(piece.sku) ? formatMoney(piece.sku.price) : "품절"}
                </span>
                <Button
                  variant="plain"
                  size="none"
                  aria-label={`${piece.product.name} 내리기`}
                  onClick={() => onPick(dropCharm(pick, piece.sku.code))}
                >
                  <X />
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tagProduct && tagSku && (
        <section>
          <h2>{tagProduct.name}</h2>
          <div className="sk-tag-row">
            <Input
              aria-label={`이니셜. 영문과 숫자 ${limits.letters}자까지`}
              placeholder={"AB12CD".slice(0, limits.letters)}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              value={pick.mark}
              disabled={!isOpen(tagSku)}
              onChange={(event) => {
                const mark = cleanMark(event.target.value, limits.letters);
                onPick({
                  ...pick,
                  mark,
                  tag: mark ? tagSku.code : pick.tag,
                });
              }}
            />
            <Button
              variant="plain"
              size="none"
              className="sk-more"
              disabled={!isOpen(tagSku)}
              onClick={() =>
                onPick(
                  pick.tag
                    ? { ...pick, tag: "", mark: "" }
                    : { ...pick, tag: tagSku.code },
                )
              }
            >
              {pick.tag ? "이름표 내리기" : "글자 없이 걸기"}
            </Button>
            <span>{isOpen(tagSku) ? formatMoney(tagSku.price) : "품절"}</span>
          </div>
        </section>
      )}
    </div>
  );
}

function Colors({
  piece: { product, sku },
  onChange,
}: {
  piece: Piece;
  onChange(code: string): void;
}) {
  if (product.skus.length < 2) return null;
  return (
    <div
      className="sk-colors"
      role="group"
      aria-label={`${product.name} ${sku.options[0]?.name ?? "옵션"}`}
    >
      {product.skus.map((item) => {
        const color = product.detail.swatches.find(({ value }) =>
          item.options.some((option) => option.value === value),
        )?.color;
        return (
          <Button
            key={item.id}
            variant="plain"
            size="none"
            aria-pressed={item.code === sku.code}
            aria-label={item.optionLabel + (isOpen(item) ? "" : ", 품절")}
            title={item.optionLabel + (isOpen(item) ? "" : " · 품절")}
            disabled={!isOpen(item)}
            onClick={() => onChange(item.code)}
          >
            {color ? <i style={{ background: color }} /> : item.optionLabel}
          </Button>
        );
      })}
    </div>
  );
}
