"use client";
import { useEffect } from "react";
import { emptyRing } from "@/lib/ring";
import { useHydrated } from "@/lib/use-hydrated";
import { useRing } from "@/services/app/state/ring";

const NONE = emptyRing();

/**
 * 이 브라우저에서 걸고 있는 내 고리. 서버가 그린 첫 화면은 빈 고리이고, 열린 다음에 저장해 둔 것을 건다.
 * 늦게 도착한 구간도 빈 고리로 맞춘 뒤에 바뀌도록 구간마다 `useHydrated` 를 본다.
 */
export function useMyRing() {
  const hydrated = useHydrated();
  const { mine, actions } = useRing((s) => ({
    mine: s.mine,
    actions: s.actions,
  }));
  useEffect(() => actions.restore(), [actions]);
  return { mine: hydrated ? mine : NONE, setMine: actions.set };
}
