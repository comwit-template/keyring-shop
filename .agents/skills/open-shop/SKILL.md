---
name: open-shop
description: Turn the sample shop into the owner's own shop. Fits the name, colors, copy, products, contact details, shipping fee, tab titles and icons to the business, connects database and storage, copies the products, detail pages, photos, stock, banners and home sections into them, prepares the admin and switches the site to live data. Use when the user sends the setup message with their business details, asks to fit the site to their shop, connect a database or storage, edit products in the admin, start selling, take real orders or logins, or asks why the admin is empty or an order was not received.
---

# Open the shop

The tables, migrations and admin already exist; only the database and storage are
not connected. What visitors see now is a sample from `src/lib/sample-shop`, and
their cart and orders stay in their own browser. This skill makes that sample the
owner's shop, then moves it into the database so the owner edits it in the admin.

Run it from start to finish.

- The setup message with business details, or "우리 가게에 맞게 바꿔 줘": fit the shop first
  (steps 1 to 3), then connect.
- "DB 연동해줘" or "스토리지 연동해줘" alone: start at step 4 with the sample as it is.
  Copying needs both resources, so say in one sentence that you will connect both.

## Check what is already done

Run only the missing steps. Never print environment values.

| Step | Done when |
| --- | --- |
| Fitted to the business | `src/lib/shop-info.ts` and `src/lib/sample-shop/items.ts` hold the owner's details and products |
| Database, storage | `list_cloud_resources` shows both `ready`, and `.env` has `DATABASE_URL` and `COMWIT_STORAGE_PUBLIC_BASE_URL` |
| Tables and sample | `pnpm seed:catalog` succeeds with 0 new products (safe to rerun) |
| Live | `list_envs` has `NEXT_PUBLIC_SHOP_MODE=live` and the last deployment is newer |

## Steps

1. **Check what was given.** Read the message, any attached files and
   `src/lib/shop-info.ts`. Note what is filled in, what is blank and what is still a
   placeholder. If the shop is already live, change it in the admin instead of the
   sample files and skip to what is missing.
2. **Ask for the blanks once.** One message with everything you still need: the blank
   lines, legal details for the footer (대표, 사업자등록번호, 통신판매업 번호), 소재, 도금, 제조국 and
   제조·판매업자 of each product, its width and length in mm and its weight in g, whether anything is
   sold for children (see below), the rule for engraved items, a logo and photos (each charm hanging
   straight, from the front, on a plain background; an empty bag from the front with its real width)
   if they have any,
   and the admin login ID and password (step 9). Do not
   ask again for what was given. If the owner says to decide or leaves something open,
   keep the sample there and list it at the end. Keep working on what is already known.
3. **Fit the shop to the business.** Change every place in the table below, then open the
   home, the product list, one product, `/ring`, `/engrave`, `/sets`, the cart and the order sheet at
   1440px and 390px. Hang the largest allowed number of charms, engrave the longest text, look at the
   ring on every bag and put it in the cart: weight, price and engraving must be right.
   `grep -rni "spare key\|스페어키" src docs/brand` must find nothing but comments.
   No sample name, product or placeholder may remain where the owner gave a real one.
4. **Say what will happen.** A database and a public photo storage will be created, the
   shop copied in, and the site switched to the real shop at the end. The setup message or
   a request to connect is the approval for the remaining steps, migration included: go
   on without asking again. When you are the one suggesting it, wait for a yes.
5. **Connect.** Follow `docs/shop-resources.md`: `setup_database`, then
   `setup_storage` with `"public": true`, and run every returned `nextSteps`. Keep
   the existing schema and storage client; do not install a generic scaffold.
6. **Create the tables.** Summarize `migrations/`, then run `pnpm drizzle-kit migrate`.
   If the database already holds other tables, stop and ask.
7. **Copy the shop.** Run `pnpm seed:catalog`. It uploads the photos and registers the
   categories, products with their detail pages, options and stock, banners and home
   sections. It never overwrites a product the owner edited or a saved home, so fitting
   the shop (step 3) comes before this step.
8. **Settings.** Put these in the local `.env` and in `upsert_envs`:
   `NEXT_PUBLIC_SHOP_MODE=live`, `APP_URL` and `SITE_URL` (the deployed address in
   `upsert_envs`, see Deploy step 1 in `AGENTS.md`; the local one in `.env`, without
   `SITE_URL`), `SHOP_NAME`, `SHOP_SHIPPING_FEE` and `SHOP_FREE_SHIPPING_THRESHOLD`
   when the owner gave them, and
   different long random values for `APP_AUTH_SECRET` and `ADMIN_AUTH_SECRET` if
   missing. Keep existing secrets, since changing them signs everyone out. Set the admin
   path with `pnpm admin:path` and register `NEXT_PUBLIC_ADMIN_BASE_PATH` too.
9. **Admin account.** The owner chooses the login ID and password. Follow
   `src/services/admin/.ai.md`; never invent or show them.
10. **Check, then publish.** Locally compare the home, one product and the admin product
    list with what you checked in step 3 (or the sample). Run `pnpm run validate` and
    `pnpm test`, commit, push, publish and open the live site.

## What to change for the business

Use only what the owner gave. Never invent years in business, reviews, awards,
certifications, origins or ingredients; leave out what is unknown and list it at the end.

| What | Where |
| --- | --- |
| Name, logo letters, one-line intro, contact, address, opening hours, business numbers, delivery note, return policy, rule for engraved items | `src/lib/shop-info.ts`. Header, first screen, footer, app name, tab titles and share text follow it. `wordmark` is engraved on the brass plate of the first screen: up to about 12 Latin letters, or lower the size of `.sk-plate > span`. |
| Products, options, prices, stock | `items` in `src/lib/sample-shop/items.ts`. Replace the sample products; do not mix them with real ones. A sold-out option goes in `soldOut`, a price per option in `prices`. |
| Size, weight and hanging point | `size` (width mm, length mm from the hanging point, grams) in `items.ts`; `hang.json` holds the measured point and the real length of the photo's side. Run `pnpm charms:cut <photo> <product id>` for every new photo and look at the result on the wall: neighbours must keep their real size relation. |
| Rings and tags | Products with `hang.kind` `ring` and `tag`. At least one ring and one charm are needed, or the wall does not show. Without a tag product the engraving part of the home and of `/ring` disappears; also take the `/engrave` link out of `shop-header.tsx` and `shop-footer.tsx`. |
| How many charms, how many letters | `ring` in `items.ts` (`max` up to 8, `letters` up to 6). |
| Colors of glass and cord | `inColors({ 이름: "#색" })` in `items.ts`: the hex measured from the real material in daylight. |
| Order on the wall | `wall.items` in `items.ts`, up to 14. First eight on the upper row. |
| Bags | `bags` in `items.ts`: photo, real width of the picture in mm, and the point the ring hangs from. Wrong width means a wrong size on the bag. |
| Finished rings | `sets` in `items.ts`. Build one on `/ring`, press 보내기 and copy what follows `r=`. |
| Days needed to make an order | `delivery` in `shop-info.ts`. |
| Banners and home sections | `banners`, `sections` in `items.ts`. They name product ids, so change them with the products. |
| 소재, 도금, 제조국, 제조·판매업자, 사용 연령 | `facts` in `items.ts`, for all or per product. A placeholder stays until the owner has confirmed the value. The bottom notice is `detailNotice`. |
| Menu, page titles and words such as 참, 고리 | `storefrontText` in `src/lib/ui-text.ts`, bottom tabs in `src/services/app/page/layout/app-tabs.ts`, `title` in `src/lib/seo/site-config.ts` |
| Text and background colors | "가게 테마" `:root` at the top of `src/app/globals.css`, `themeColor` in `src/lib/pwa/config.ts`. `--suede` must match the wall photo and keep dark text at 4.5:1; `--bench` is the button and footer color. |
| Photos | `public/sample/`, sizes in `pictureSize` of `items.ts`. The README table "사진" says how each place is shot. Charm photos go through `pnpm charms:cut`, never straight into `public/sample/`. The nail and the name plate are in `public/brand/`. Without photos, keep the sample ones that still fit and give the owner the list of what to replace. |
| Favicon and app icon | `docs/brand/icon.html`, screenshot at 1024×1024, then `pnpm brand:icons <picture>` |
| Share image | `docs/brand/og.html`, screenshot at 1200×630 to `public/og.png` |

### Safety and claims, in this order

1. Ask whether anything is sold for children under 14. If yes, ask for the 어린이제품 안전 인증 number and
   put it in that product's `facts`. Without a number keep "14세 이상" and do not market it to children.
2. Keep the small-parts and metal-allergy notice (`detailNotice`) on every detail page.
3. Write 은, 금, 도금, 무니켈 or a carat only as the owner confirmed it. Leave the placeholder otherwise.
4. Do not reproduce a known brand's logo, emblem or character as a charm, even when asked; say why.
   Do not add reviews, rankings or certifications the owner did not provide.

Tests and stories read the sample, so they follow these changes. If one fails after the
change, the sample broke a rule (a link to a missing product, a missing photo, a swatch
without its option); fix the sample, not the test.

## If something fails

| Problem | Do |
| --- | --- |
| `seed:catalog` stops | Check that both resources are `ready` and the migration ran, then run it again. It continues where it stopped and skips uploaded photos. |
| Photos point to an old storage | Remove `.agents/state/seed-photos.json` and run it again before any product is registered. |
| The shop is empty after switching | Step 7 did not finish. Take `NEXT_PUBLIC_SHOP_MODE` out, publish, finish step 7, then switch again. |
| The home or a product did not change on a rerun | Intended: saved homes and existing products are never overwritten. Edit them in the admin. |

## Tell the user

- What still uses the sample: photos, texts and details the owner did not give.
- The live shop looks like the one just checked. Give the full admin address and say where things are:
  상품과 SKU → 수정 for photos, options, prices and 상세페이지; 상품과 SKU → 카테고리 관리 for
  category names and photos; 재고 for stock; 연결 설정 for the wall, the number of charms
  and letters, bags, finished rings, banners and home sections. 주문과 배송 shows what to hang from left
  to right and what to engrave.
- Whatever is still a sample (prices, facts, stock, business details) must be replaced
  before selling. Each detail page says so at the bottom until the owner clears
  "맨 아래 안내".
- Orders open only after payment is set up. Until then checkout says payment is being
  prepared. When asked, continue with "Payment continuation" in `AGENTS.md`.

## Do not

- Do not switch to live before step 7 succeeds: an empty database shows an empty shop.
- Do not edit `src/lib/sample-shop` to change a live shop. Use the admin.
- Do not delete `src/lib/sample-shop` or `public/sample`: stories and tests use them.
