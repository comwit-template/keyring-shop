"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search, ShoppingBag, UserRound } from "lucide-react";
import { useMobile } from "@comwit/ui";
import { Button } from "@/lib/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/lib/components/ui/dialog";
import { Input } from "@/lib/components/ui/input";
import { countItems } from "@/lib/ring";
import { shopInfo } from "@/lib/shop-info";
import { storefrontText as text } from "@/lib/ui-text";
import { useHydrated } from "@/lib/use-hydrated";
import { useCart } from "@/services/app/state/cart";
import { useCatalog } from "@/services/app/state/catalog";
import { useUser } from "@/services/app/state/user";

// Non-tab desktop routes have no mobile back bar. Keep their navigation in the group.
export function DesktopShopNavigation() {
  const { isMobile, detected } = useMobile();
  return detected && !isMobile ? <StoreNavigation showMenu /> : null;
}

export function ShopHeader() {
  const { isMobile } = useMobile();
  return <StoreNavigation showMenu={!isMobile} />;
}

function StoreNavigation({ showMenu }: { showMenu: boolean }) {
  return (
    <header className="shop-header">
      <Link href="/" className="shop-wordmark">
        {shopInfo.wordmark}
      </Link>
      {showMenu && <Menu />}
      <div className="sk-tools">
        <SearchButton />
        {showMenu && (
          <Link href="/account" aria-label={text.pages.account}>
            <UserRound />
          </Link>
        )}
        <CartLink />
      </div>
    </header>
  );
}

function Menu() {
  const home = useCatalog((s) => s.home.load()).data;
  return (
    <nav aria-label="쇼핑 메뉴">
      <Link href="/products">{text.allCategories}</Link>
      {home?.categories?.map((category) => (
        <Link key={category.id} href={`/products?category=${category.id}`}>
          {category.name}
        </Link>
      ))}
      <Link href="/sets">{text.pages.sets}</Link>
      <Link href="/engrave">{text.pages.engrave}</Link>
      <Link href="/ring">{text.pages.ring}</Link>
    </nav>
  );
}

function CartLink() {
  const me = useUser((s) => s.me?.data);
  const cart = useCart((s) => (me ? s.cart.load(me.id) : s.cart)?.data);
  const hydrated = useHydrated();
  const count = !hydrated ? 0 : countItems(cart?.items ?? []);
  return (
    <Link href="/cart" aria-label={count ? `장바구니 ${count}개` : "장바구니"}>
      <ShoppingBag />
      {count > 0 && <b>{count}</b>}
    </Link>
  );
}

function SearchButton() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <>
      <Button
        variant="plain"
        size="none"
        className="sk-search-button"
        aria-label={text.searchProducts}
        onClick={() => setOpen(true)}
      >
        <Search />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent aria-describedby={undefined} className="sk-search">
          <DialogTitle>{text.searchProducts}</DialogTitle>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const query = String(
                new FormData(event.currentTarget).get("search") ?? "",
              ).trim();
              setOpen(false);
              router.push(
                query
                  ? "/products?search=" + encodeURIComponent(query)
                  : "/products",
              );
            }}
          >
            <Input
              bare
              name="search"
              autoFocus
              maxLength={120}
              aria-label={text.searchProducts}
              placeholder="유리, 매듭, 조개"
            />
            <Button
              variant="plain"
              size="none"
              type="submit"
              aria-label={text.search}
            >
              <Search />
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
