"use client";

import Link from "next/link";
import { Suspense } from "react";
import { X } from "lucide-react";
import { EmptyState } from "@/lib/components/ui/empty-state";
import { storefrontText as text } from "@/lib/ui-text";
import { useCatalog } from "@/services/app/state/catalog";
import { ProductList } from "./product-list";
import { ProductListSkeleton } from "./skeleton";

type Key = "category" | "search";

export function Catalog({ params }: { params: URLSearchParams }) {
  const home = useCatalog((s) => s.home.suspend());
  if (home.isError) return <p role="alert">{home.error}</p>;
  const { categories = [] } = home.data ?? {};
  const categoryId = params.get("category") ?? "";
  const search = params.get("search") ?? "";
  const selected = categories.find((c) => c.id === categoryId);

  function hrefFor(key: Key, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    return next.size ? "/products?" + next.toString() : "/products";
  }
  const link = (value: string, label: string) => (
    <li key={value}>
      <Link
        scroll={false}
        href={hrefFor("category", value)}
        aria-current={categoryId === value ? "true" : undefined}
      >
        {label}
      </Link>
    </li>
  );

  return (
    <>
      <h1 className="shop-page-title">
        {search ? `“${search}”` : (selected?.name ?? text.allProducts)}
        {search && (
          <Link href={hrefFor("search", "")} aria-label="검색 지우기">
            <X />
          </Link>
        )}
      </h1>
      {categories.length > 0 && (
        <nav className="shop-filters" aria-label="종류 거르기">
          <ul>
            {link("", text.allCategories)}
            {categories.map((c) => link(c.id, c.name))}
          </ul>
        </nav>
      )}
      {categoryId && !selected ? (
        <EmptyState title={text.empty} />
      ) : (
        <Suspense key={"list?" + params} fallback={<ProductListSkeleton />}>
          <ProductList params={params} limits={home.data?.ring} />
        </Suspense>
      )}
    </>
  );
}
