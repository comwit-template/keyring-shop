import type { RingPick } from "@/lib/ring";
export type RingState = {
  /** 이 브라우저에서 걸고 있는 내 고리. */
  mine: RingPick;
  /** 저장해 둔 고리를 읽었는지. 읽기 전에 덮어쓰지 않는다. */
  restored: boolean;
};
export type RingActions = {
  /** 저장해 둔 고리를 한 번만 불러온다. */
  restore(): void;
  /** 고리를 바꾸고 이 브라우저에 남긴다. */
  set(pick: RingPick): void;
};
