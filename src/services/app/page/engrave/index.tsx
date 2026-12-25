"use client";
import { Suspense } from "react";
import { AppScreen } from "@/lib/components/ui/app-screen";
import { ShopFooter } from "@/services/app/_components/shop-footer";
import { Engraver } from "./engraver";

export default function Engrave() {
  return (
    <AppScreen>
      <main className="sk-engrave-page">
        <Suspense
          fallback={
            <div className="shop-loading" role="status">
              이름표를 꺼내는 중…
            </div>
          }
        >
          <Engraver />
        </Suspense>
      </main>
      <ShopFooter />
    </AppScreen>
  );
}
