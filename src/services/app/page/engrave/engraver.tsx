"use client";
import { useRouter } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { formatMoney } from "@/lib/commerce";
import { Button } from "@/lib/components/ui/button";
import { Input } from "@/lib/components/ui/input";
import { TextField } from "@/lib/components/ui/text-field";
import {
  ALL_PRODUCTS,
  cleanMark,
  defaultSku,
  findPiece,
  formatGrams,
  isOpen,
  productsOf,
} from "@/lib/ring";
import { shopInfo } from "@/lib/shop-info";
import { storefrontText as text } from "@/lib/ui-text";
import { hookStyle, Nail, PiecePhoto } from "@/services/app/_components/piece";
import { useMyRing } from "@/services/app/_components/use-my-ring";
import { useCatalog } from "@/services/app/state/catalog";

/** 이름표에 글자를 새겨 보고 내 고리에 건다. */
export function Engraver() {
  const router = useRouter();
  const { home, products } = useCatalog((s) => ({
    home: s.home.suspend().data,
    products: s.list.suspend(ALL_PRODUCTS).data.items,
  }));
  const { mine, setMine } = useMyRing();
  const [typed, setTyped] = useState<string>();
  const [tag] = productsOf(products, "tag");
  const piece = tag && findPiece(products, defaultSku(tag)?.code ?? "", "tag");
  if (!home || !piece)
    return (
      <div className="shop-section">
        <h1 className="shop-page-title">{text.pages.engrave}</h1>
        <p className="shop-empty">{text.empty}</p>
      </div>
    );
  const { letters } = home.ring;
  const mark = typed ?? cleanMark(mine.mark, letters);
  const open = isOpen(piece.sku);
  return (
    <div className="sk-engraver">
      <div
        className="sk-engrave-show"
        style={{ "--tall": piece.hang.length + 8 } as CSSProperties}
      >
        <span className="sk-hang-point">
          <Nail />
          <span className="sk-hook" style={hookStyle(piece)}>
            <PiecePhoto piece={piece} mark={mark} eager />
          </span>
        </span>
      </div>
      <form
        className="sk-panel"
        onSubmit={(event) => {
          event.preventDefault();
          setMine({ ...mine, tag: piece.sku.code, mark });
          router.push("/ring");
        }}
      >
        <h1 className="shop-page-title">{text.pages.engrave}</h1>
        <p className="shop-description">{piece.product.description}</p>
        <TextField label={`새길 글자 · 영문과 숫자 ${letters}자까지`}>
          <Input
            className="sk-letters"
            value={mark}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder={"AB12CD".slice(0, letters)}
            onChange={(event) =>
              setTyped(cleanMark(event.target.value, letters))
            }
          />
        </TextField>
        <dl className="sk-sum">
          <div>
            <dt>크기</dt>
            <dd>
              {piece.hang.width}×{piece.hang.length}mm
            </dd>
          </div>
          <div>
            <dt>무게</dt>
            <dd>{formatGrams(piece.hang.grams)}</dd>
          </div>
          <div>
            <dt>새김까지</dt>
            <dd>{formatMoney(piece.sku.price)}</dd>
          </div>
        </dl>
        <Button size="lg" type="submit" disabled={!open || !mark}>
          {open ? "내 고리에 걸기" : "품절"}
        </Button>
        {shopInfo.engraved && <p className="sk-note">{shopInfo.engraved}</p>}
      </form>
    </div>
  );
}
