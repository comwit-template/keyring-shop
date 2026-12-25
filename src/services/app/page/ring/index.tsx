"use client";
import { Suspense } from "react";
import { AppScreen } from "@/lib/components/ui/app-screen";
import { ShopFooter } from "@/services/app/_components/shop-footer";
import { RingMaker } from "./ring-maker";

export default function Ring() {
  return (
    <AppScreen>
      <main className="sk-ring-page">
        <Suspense
          fallback={
            <div className="shop-loading" role="status">
              고리를 꺼내는 중…
            </div>
          }
        >
          <RingMaker />
        </Suspense>
      </main>
      <ShopFooter />
    </AppScreen>
  );
}
