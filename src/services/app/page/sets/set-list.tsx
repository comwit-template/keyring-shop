"use client";
import { ALL_PRODUCTS } from "@/lib/ring";
import { storefrontText as text } from "@/lib/ui-text";
import { SetCard } from "@/services/app/_components/set-card";
import { useCatalog } from "@/services/app/state/catalog";

export function SetList() {
  const { home, products } = useCatalog((s) => ({
    home: s.home.suspend().data,
    products: s.list.suspend(ALL_PRODUCTS).data.items,
  }));
  if (!home?.sets.length) return <p className="shop-empty">{text.empty}</p>;
  return (
    <div className="sk-sets">
      {home.sets.map((set, index) => (
        <SetCard
          key={set.name}
          set={set}
          products={products}
          bags={home.bags}
          limits={home.ring}
          eager={index < 3}
        />
      ))}
    </div>
  );
}
