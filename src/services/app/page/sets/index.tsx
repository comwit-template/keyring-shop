"use client";
import { Suspense } from "react";
import { AppScreen } from "@/lib/components/ui/app-screen";
import { storefrontText as text } from "@/lib/ui-text";
import { ShopFooter } from "@/services/app/_components/shop-footer";
import { SetList } from "./set-list";

export default function Sets() {
  return (
    <AppScreen>
      <main className="shop-section">
        <h1 className="shop-page-title">{text.pages.sets}</h1>
        <Suspense
          fallback={
            <div className="shop-loading" role="status">
              불러오는 중…
            </div>
          }
        >
          <SetList />
        </Suspense>
      </main>
      <ShopFooter />
    </AppScreen>
  );
}
