"use client";
import Link from "next/link";
import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { formatMoney, type ProductView } from "@/lib/commerce";
import {
  defaultSku,
  dropCharm,
  findPiece,
  hangCharm,
  isOpen,
  moveCharm,
  nearestSpot,
  resolveRing,
  type Piece,
  type RingLimits,
  type RingPick,
  type RingView,
} from "@/lib/ring";
import { storefrontText as text } from "@/lib/ui-text";
import { cn } from "@/lib/utils/cn";
import { Nail, PiecePhoto, RingFigure, mm } from "./piece";

/** 손가락으로 끌 때는 잠깐 눌러야 집힌다. 그 전에 움직이면 화면을 내리는 것으로 본다. */
const HOLD_MS = 180;
const EASE = "cubic-bezier(0.3, 0.7, 0.2, 1)";

type From = "wall" | "ring";
type Point = { x: number; y: number };
type Drag = { piece: Piece; scale: number; from: From };
type Board = {
  products: ProductView[];
  limits: RingLimits;
  view: RingView;
  /** 지금 끌고 있는 상품. */
  held: string;
  /** 못에 걸어 둔 색. 고리에 걸기 전에 고른 것이다. */
  shown: Record<string, string>;
  message: string;
  /** 끌어다 놓는 자리를 알려 준다. */
  mark(element: HTMLDivElement | null): void;
  press(event: PointerEvent<HTMLElement>, piece: Piece, from: From): void;
  toggle(piece: Piece, from: From, element: HTMLElement): void;
  step(piece: Piece, by: number): void;
  paint(product: ProductView, code: string): void;
  /** 옮겨 온 참이 어디서 날아왔는지. 한 번 읽으면 비운다. */
  land(id: string): Point | null;
  swing(grams: number, from: Point | null): void;
};
const BoardContext = createContext<Board | null>(null);
function useBoard() {
  const board = useContext(BoardContext);
  if (!board) throw new Error("HookBoard 안에서만 쓸 수 있다.");
  return board;
}
const calm = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const middleOf = (element: Element): Point => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};

/**
 * 못과 고리가 함께 쓰는 판. 누르기, 끌기, 자판이 모두 같은 규칙(`src/lib/ring.ts`)으로 고리를 바꾼다.
 * 고리를 무엇으로 간직할지는 `pick` 과 `onPick` 을 주는 화면이 정한다.
 */
export function HookBoard({
  products,
  limits,
  pick,
  onPick,
  className,
  style,
  children,
}: {
  products: ProductView[];
  limits: RingLimits;
  pick: RingPick;
  onPick(pick: RingPick): void;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const zone = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const flight = useRef<{ id: string; at: Point } | null>(null);
  /** 끌고 난 손을 떼면 따라오는 누르기를 한 번 넘긴다. */
  const dragged = useRef(false);
  const stop = useRef<(() => void) | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [message, setMessage] = useState("");
  const [shown, setShown] = useState<Record<string, string>>({});
  const view = resolveRing(products, pick, limits);
  const nameOf = (piece: Piece) => piece.product.name;

  useEffect(() => () => stop.current?.(), []);

  function mark(element: HTMLDivElement | null) {
    zone.current = element;
  }
  function commit(next: RingPick, said: string) {
    onPick(next);
    setMessage(said);
  }
  function takeOff(piece: Piece) {
    const next =
      piece.hang.kind === "tag"
        ? { ...view.pick, tag: "", mark: "" }
        : dropCharm(view.pick, piece.sku.code);
    setShown((old) => ({ ...old, [piece.product.id]: piece.sku.code }));
    commit(next, `${nameOf(piece)}, 고리에서 내렸어요.`);
  }
  function toggle(piece: Piece, from: From, element: HTMLElement) {
    if (dragged.current) return;
    const photo = element.querySelector(".sk-photo");
    if (photo) flight.current = { id: piece.product.id, at: middleOf(photo) };
    if (from === "ring") {
      const keyboard = element.matches(":focus-visible");
      takeOff(piece);
      if (keyboard)
        root.current
          ?.querySelector<HTMLElement>(`[data-nail="${piece.product.id}"]`)
          ?.focus();
      return;
    }
    const next = hangCharm(products, view.pick, piece.sku.code, limits.max);
    if (next === view.pick) {
      flight.current = null;
      setMessage(text.fullRing(limits.max));
    } else
      commit(
        next,
        `${nameOf(piece)}, 고리에 걸었어요. ${next.charms.length}개째.`,
      );
  }
  function step(piece: Piece, by: number) {
    const from = view.pick.charms.indexOf(piece.sku.code);
    const next = moveCharm(view.pick, piece.sku.code, from + by);
    if (next !== view.pick)
      commit(
        next,
        `${nameOf(piece)}, ${next.charms.indexOf(piece.sku.code) + 1}번째 자리로 옮겼어요.`,
      );
  }
  function paint(product: ProductView, code: string) {
    setShown((old) => ({ ...old, [product.id]: code }));
    if (view.charms.some((piece) => piece.product.id === product.id))
      commit(hangCharm(products, view.pick, code, limits.max), "");
  }

  function press(event: PointerEvent<HTMLElement>, piece: Piece, from: From) {
    dragged.current = false;
    if (event.button !== 0 || piece.hang.kind !== "charm" || stop.current)
      return;
    const photo = event.currentTarget.querySelector<HTMLElement>(".sk-photo");
    const { base } = view;
    if (!photo || !base) return;
    const { pointerId } = event;
    const touch = event.pointerType !== "mouse";
    const start = { x: event.clientX, y: event.clientY };
    const middle = middleOf(photo);
    const size = photo.offsetWidth;
    const scale = size / piece.hang.side;
    const grab = { x: start.x - middle.x, y: start.y - middle.y };
    const before = view.pick;
    const { code } = piece.sku;
    let now = before;
    let lifted = false;
    let last = start;

    const place = () => {
      if (ghost.current)
        ghost.current.style.translate = `${last.x - grab.x - size / 2}px ${last.y - grab.y - size / 2}px`;
    };
    const lift = () => {
      lifted = true;
      dragged.current = true;
      setDrag({ piece, scale, from });
      requestAnimationFrame(place);
    };
    const follow = () => {
      place();
      const box = zone.current?.getBoundingClientRect();
      const ring = zone.current?.querySelector<HTMLElement>(".sk-ring");
      if (!box || !ring) return;
      const over =
        last.x > box.left - 16 &&
        last.x < box.right + 16 &&
        last.y > box.top - 16 &&
        last.y < box.bottom + 16;
      const hung = now.charms.includes(code);
      if (!over) {
        if (hung) {
          now = dropCharm(now, code);
          setShown((old) => ({ ...old, [piece.product.id]: code }));
          commit(now, "");
        }
        return;
      }
      const unit = ring.offsetWidth / base.hang.side;
      const hook =
        last.x -
        grab.x +
        (piece.hang.x - 0.5) * size -
        ring.getBoundingClientRect().left;
      const extra = (hung ? 0 : 1) + (now.tag ? 1 : 0);
      const at = nearestSpot(base.hang, now.charms.length + extra, hook / unit);
      const next = hung
        ? moveCharm(now, code, at)
        : hangCharm(products, now, code, limits.max, at);
      if (next !== now) {
        now = next;
        commit(now, "");
      } else if (!hung) setMessage(text.fullRing(limits.max));
    };
    const move = (e: globalThis.PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      last = { x: e.clientX, y: e.clientY };
      const far = Math.hypot(last.x - start.x, last.y - start.y);
      if (!lifted) {
        if (touch && from === "wall") {
          if (far > 9) end();
          return;
        }
        if (far < 5) return;
        lift();
      }
      follow();
    };
    const up = (e: globalThis.PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      if (lifted) {
        flight.current = {
          id: piece.product.id,
          at: { x: last.x - grab.x, y: last.y - grab.y },
        };
        const place = now.charms.indexOf(code) + 1;
        setMessage(
          place
            ? `${piece.product.name}, ${place}번째 자리에 걸었어요.`
            : now.charms.length >= limits.max && from === "wall"
              ? text.fullRing(limits.max)
              : `${piece.product.name}, 못에 걸어 뒀어요.`,
        );
      }
      end();
    };
    const cancel = (e: globalThis.PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      if (lifted && now !== before) onPick(before);
      end();
    };
    const hold = (e: TouchEvent) => {
      if (lifted && e.cancelable) e.preventDefault();
    };
    const quiet = (e: Event) => e.preventDefault();
    const timer =
      touch && from === "wall" ? window.setTimeout(lift, HOLD_MS) : 0;
    const end = () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("touchmove", hold);
      window.removeEventListener("contextmenu", quiet);
      stop.current = null;
      setDrag(null);
      // 뒤따라오는 click 이 지나간 다음에 다시 누를 수 있게 한다.
      window.setTimeout(() => (dragged.current = false), 60);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("touchmove", hold, { passive: false });
    if (touch) window.addEventListener("contextmenu", quiet);
    stop.current = end;
  }

  function land(id: string) {
    const found = flight.current;
    if (found?.id !== id) return null;
    flight.current = null;
    return found.at;
  }
  /** 무거운 참일수록 고리가 크게 흔들린다. 고리는 못을, 참은 고리를 축으로 돈다. */
  function swing(grams: number, from: Point | null) {
    const ring = zone.current?.querySelector<HTMLElement>(".sk-ring");
    if (!ring || calm()) return;
    const side = from && from.x > middleOf(ring).x ? 1 : -1;
    const wide = Math.min(5.5, 1.4 + grams * 0.11) * side;
    const waves = (size: number, late: number) =>
      Array.from({ length: 25 }, (_, i) => {
        const t = i / 24;
        const turn =
          size * Math.sin(t * Math.PI * 6 - late) * Math.exp(-t * 3.6);
        return { transform: `rotate(${i === 24 ? 0 : turn.toFixed(3)}deg)` };
      });
    ring.animate(waves(wide, 0), { duration: 2100, easing: "linear" });
    for (const [i, hook] of ring.querySelectorAll(".sk-hook").entries())
      hook.animate(waves(-wide * 1.5, 0.5 + i * 0.12), {
        duration: 2300,
        easing: "linear",
      });
  }

  return (
    <BoardContext
      value={{
        products,
        limits,
        view,
        held: drag?.piece.product.id ?? "",
        shown,
        message,
        mark,
        press,
        toggle,
        step,
        paint,
        land,
        swing,
      }}
    >
      <div
        ref={root}
        className={cn("sk-board", className)}
        style={style}
        data-dragging={drag ? true : undefined}
      >
        {children}
        <p className="sr-only" role="status">
          {message}
        </p>
        {drag && (
          <div
            ref={ghost}
            className="sk-ghost"
            style={{ "--mm": `${drag.scale}px` } as CSSProperties}
          >
            <PiecePhoto piece={drag.piece} />
          </div>
        )}
      </div>
    </BoardContext>
  );
}

/** 참이 나타나면 떠나온 자리에서 날아와 걸린다. */
function useLanding(
  id: string,
  here: boolean,
  onLand?: (from: Point | null) => void,
) {
  const board = useBoard();
  const ref = useRef<HTMLButtonElement>(null);
  const first = useRef(true);
  const arrive = useEffectEvent(() => {
    const from = board.land(id);
    const photo = ref.current?.querySelector<HTMLElement>(".sk-photo");
    const skip = first.current && !from;
    if (!photo || skip) return;
    if (!from || calm()) {
      onLand?.(from);
      return;
    }
    const to = middleOf(photo);
    const x = from.x - to.x;
    const y = from.y - to.y;
    const far = Math.hypot(x, y);
    photo
      .animate(
        [
          { translate: `${x}px ${y}px` },
          {
            translate: `${x * 0.45}px ${y * 0.45 - Math.min(60, far * 0.16)}px`,
            offset: 0.5,
          },
          { translate: "0px 0px" },
        ],
        { duration: Math.min(620, 220 + far * 0.7), easing: EASE },
      )
      .finished.then(() => onLand?.(from))
      .catch(() => {});
  });
  const settled = here && board.held !== id;
  useEffect(() => {
    if (settled) arrive();
    first.current = false;
  }, [settled]);
  return ref;
}

/** 못 하나와 거기 걸린 참, 아래의 값 종이. */
export function Peg({
  product,
  eager,
  style,
}: {
  product: ProductView;
  eager?: boolean;
  style?: CSSProperties;
}) {
  const board = useBoard();
  const onRing = board.view.charms.find(
    (piece) => piece.product.id === product.id,
  );
  const code =
    onRing?.sku.code ?? board.shown[product.id] ?? defaultSku(product)?.code;
  const piece = findPiece(board.products, code ?? "", "charm");
  const ref = useLanding(product.id, !onRing);
  if (!piece) return null;
  const { hang, sku } = piece;
  const soldOut = !isOpen(sku);
  const colors = product.skus.flatMap((item) => {
    const color = product.detail.swatches.find(({ value }) =>
      item.options.some((option) => option.value === value),
    )?.color;
    return color && hang.tint ? [{ item, color }] : [];
  });
  return (
    <li
      className="sk-peg"
      data-empty={onRing ? true : undefined}
      data-sold={soldOut || undefined}
      style={style}
    >
      <Nail />
      <button
        ref={ref}
        type="button"
        className="sk-grab"
        data-nail={product.id}
        data-held={board.held === product.id || undefined}
        aria-pressed={Boolean(onRing)}
        aria-label={`${product.name} ${formatMoney(sku.price)}, ${soldOut ? "품절" : onRing ? text.unhang : text.hang}`}
        disabled={soldOut && !onRing}
        style={{
          left: mm(-hang.width / 2 - 4),
          top: mm(-6),
          width: mm(hang.width + 8),
          height: mm(hang.length + 9),
        }}
        onPointerDown={(event) =>
          !onRing && !soldOut && board.press(event, piece, "wall")
        }
        onClick={(event) =>
          onRing
            ? board.toggle(onRing, "ring", event.currentTarget)
            : board.toggle(piece, "wall", event.currentTarget)
        }
      >
        <PiecePhoto
          piece={piece}
          eager={eager}
          style={{
            left: mm(hang.width / 2 + 4 - hang.x * hang.side),
            top: mm(6 - hang.y * hang.side),
            transformOrigin: `${hang.x * 100}% ${hang.y * 100}%`,
          }}
        />
      </button>
      <div className="sk-paper" style={{ top: mm(hang.length + 8) }}>
        <Link href={`/products/${product.id}`}>
          {product.name}
          {colors.length > 1 && (
            <span className="sk-color-link">색상 선택</span>
          )}
        </Link>
        <span>{soldOut ? "품절" : formatMoney(sku.price)}</span>
        {colors.length > 1 && (
          <div
            className="sk-dots"
            role="group"
            aria-label={`${product.name} 색`}
          >
            {colors.map(({ item, color }) => (
              <button
                key={item.id}
                type="button"
                aria-label={item.optionLabel + (isOpen(item) ? "" : ", 품절")}
                aria-pressed={item.code === sku.code}
                disabled={!isOpen(item)}
                style={{ backgroundColor: color }}
                onClick={() => board.paint(product, item.code)}
              />
            ))}
          </div>
        )}
      </div>
    </li>
  );
}

function HungCharm({
  piece,
  index,
  photo,
}: {
  piece: Piece;
  index: number;
  photo: ReactNode;
}) {
  const board = useBoard();
  const { product, hang } = piece;
  const { charms, pick } = board.view;
  const ref = useLanding(product.id, true, (from) =>
    board.swing(hang.grams, from),
  );
  const isTag = hang.kind === "tag";
  const label = isTag
    ? `${product.name}${pick.mark ? ` ${pick.mark}` : ""}. 누르면 내려요.`
    : `${product.name}, ${charms.length}개 중 ${index + 1}번째. 왼쪽 오른쪽 화살표로 자리를 바꾸고, 누르면 내려요.`;
  return (
    <button
      ref={ref}
      type="button"
      className="sk-hung-grab"
      data-held={board.held === product.id || undefined}
      aria-label={label}
      onPointerDown={(event) => board.press(event, piece, "ring")}
      onClick={(event) => board.toggle(piece, "ring", event.currentTarget)}
      onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
        if (event.key === "Delete" || event.key === "Backspace") {
          event.preventDefault();
          board.toggle(piece, "ring", event.currentTarget);
        }
        const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (!by || isTag) return;
        event.preventDefault();
        board.step(piece, by);
      }}
    >
      {photo}
      <span
        aria-hidden="true"
        className="sk-hit"
        style={{
          left: mm(hang.x * hang.side - hang.width / 2 - 1),
          top: mm(hang.y * hang.side - 4),
          width: mm(hang.width + 2),
          height: mm(hang.length + 5),
        }}
      />
    </button>
  );
}

/** 가운데 고리. 여기로 끌어 오면 걸리고, 밖으로 끌어 내면 못으로 돌아간다. */
export function RingZone({
  className,
  children,
  before,
}: {
  className?: string;
  /** 고리 앞에 놓는 것. */
  before?: ReactNode;
  children?: ReactNode;
}) {
  const board = useBoard();
  const { view, mark } = board;
  return (
    <div
      ref={mark}
      className={cn("sk-zone", className)}
      role="group"
      aria-label={text.pages.ring}
    >
      {before}
      <div className="sk-hang-point">
        <Nail />
        <RingFigure
          view={view}
          eager
          renderHung={(piece, index, photo) => (
            <HungCharm piece={piece} index={index} photo={photo} />
          )}
        />
      </div>
      {children}
    </div>
  );
}

/** 고리 아래에 한 줄로 보이는 말. 다 찼을 때 까닭을 알려 준다. */
export function BoardHint() {
  const { view, message, limits } = useBoard();
  const full = message === text.fullRing(limits.max);

  return (
    <p className="sk-hint" aria-hidden="true">
      {full
        ? message
        : view.charms.length
          ? "걸린 참을 누르면 빠지고, 끌면 순서가 바뀝니다."
          : text.emptyRing}
    </p>
  );
}
