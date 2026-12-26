// 참, 고리, 이름표 사진의 바탕을 지우고, 걸리는 점과 실제 크기를 재서 src/lib/sample-shop/hang.json 에 적는다.
//   pnpm charms:cut <사진> <상품 id>
//   상품의 크기(mm)와 색은 src/lib/sample-shop/items.ts 에서 읽는다. 결과는 public/sample/ 에 들어간다.
//
// 바탕은 고른 한 가지 색이어야 한다. 초록, 파랑, 자홍 바탕이면 그 색을 빼고, 색을 입힐 유리는 가운데 회색(#808080) 바탕에서
// 찍어 밝은 곳과 어두운 곳을 따로 읽는다. 색을 입힐 끈은 흰 끈을 초록 바탕에서 찍는다.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

const OUT = 1000;
const THUMB = 480;
const PLACES = "src/lib/sample-shop/hang.json";
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const median = (list) => list.sort((a, b) => a - b)[list.length >> 1] ?? 0;

async function pixels(input) {
  const { data, info } = await sharp(input)
    .removeAlpha()
    .toColourspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}
/** 네 모서리에서 잰 바탕색. 조금 기운 바탕도 자리마다 맞춘다. */
function backdrop({ data, w, h }) {
  const corner = (right, bottom) => {
    const got = [[], [], []];
    for (let y = 2; y < 42; y += 3)
      for (let x = 2; x < 42; x += 3) {
        const i = ((bottom ? h - 1 - y : y) * w + (right ? w - 1 - x : x)) * 3;
        for (let c = 0; c < 3; c++) got[c].push(data[i + c]);
      }
    return got.map(median);
  };
  const [a, b, c, d] = [
    corner(false, false),
    corner(true, false),
    corner(false, true),
    corner(true, true),
  ];
  return (x, y) => {
    const u = x / w;
    const v = y / h;
    return [0, 1, 2].map(
      (i) =>
        (a[i] * (1 - u) + b[i] * u) * (1 - v) + (c[i] * (1 - u) + d[i] * u) * v,
    );
  };
}

/** 색 바탕을 뺀다. 가장자리에 묻은 바탕색도 함께 지운다. */
function keyColor(photo) {
  const { data, w, h } = photo;
  const at = backdrop(photo);
  const [r0, g0, b0] = at(w / 2, h / 2);
  // 바탕에서 두드러진 채널. 초록은 g, 파랑은 b, 자홍은 r 과 b 다.
  const kind =
    g0 > Math.max(r0, b0) + 40
      ? "green"
      : b0 > Math.max(r0, g0) + 40
        ? "blue"
        : Math.min(r0, b0) > g0 + 40
          ? "magenta"
          : null;
  if (!kind) throw new Error(`바탕색이 옅다: ${[r0, g0, b0].map(Math.round)}`);
  const spread = ([r, g, b]) =>
    kind === "green"
      ? g - Math.max(r, b)
      : kind === "blue"
        ? b - Math.max(r, g)
        : Math.min(r, b) - g;
  const rgba = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 3;
      const key = at(x, y);
      const c = [data[i], data[i + 1], data[i + 2]];
      const alpha = clamp((1 - spread(c) / spread(key) - 0.05) / 0.9);
      const f = c.map((v, n) =>
        alpha > 0.02 ? clamp((v - (1 - alpha) * key[n]) / alpha, 0, 255) : 0,
      );
      if (kind === "green") f[1] = Math.min(f[1], Math.max(f[0], f[2]) + 4);
      if (kind === "blue") f[2] = Math.min(f[2], Math.max(f[0], f[1]) + 4);
      if (kind === "magenta") {
        const top = f[1] + 4;
        const over = Math.max(0, Math.min(f[0], f[2]) - top);
        f[0] -= over;
        f[2] -= over;
      }
      rgba.set([...f.map((v) => v / 255), alpha], (y * w + x) * 4);
    }
  return { rgba, w, h };
}

/** 바깥에서 바탕을 따라 채워 물건의 윤곽을 얻는다. 유리 가운데가 바탕과 같은 회색이어도 안쪽으로 남는다. */
function silhouette(isBackdrop, w, h) {
  const outside = new Uint8Array(w * h);
  const queue = [];
  const visit = (x, y) => {
    const i = y * w + x;
    if (outside[i] || !isBackdrop(i)) return;
    outside[i] = 1;
    queue.push(i);
  };
  for (let x = 0; x < w; x++) {
    visit(x, 0);
    visit(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    visit(0, y);
    visit(w - 1, y);
  }
  while (queue.length) {
    const i = queue.pop();
    const x = i % w;
    const y = (i / w) | 0;
    if (x > 0) visit(x - 1, y);
    if (x < w - 1) visit(x + 1, y);
    if (y > 0) visit(x, y - 1);
    if (y < h - 1) visit(x, y + 1);
  }
  return outside;
}

/** 쇠고리에 둘러싸인 구멍은 유리가 아니다. 가장자리가 대부분 쇠인 안쪽 빈 곳을 바깥으로 돌린다. */
function openHoles(outside, flat, metal, w, h) {
  const seen = new Uint8Array(w * h);
  for (let start = 0; start < w * h; start++) {
    if (seen[start] || outside[start] || !flat(start)) continue;
    const area = [start];
    seen[start] = 1;
    let edge = 0;
    let brass = 0;
    for (let n = 0; n < area.length; n++) {
      const i = area[n];
      for (const next of [i - 1, i + 1, i - w, i + w]) {
        if (next < 0 || next >= w * h || seen[next]) continue;
        if (flat(next)) {
          seen[next] = 1;
          area.push(next);
        } else {
          edge++;
          if (metal[next] > 0.02) brass++;
        }
      }
    }
    if (area.length > 60 && brass > edge * 0.6)
      for (const i of area) outside[i] = 1;
  }
}

/** 둘레 reach 칸에서 가장 큰(또는 작은) 값을 퍼뜨린다. */
function spread(from, pick, w, h, reach) {
  const along = (values, step, lines, length, stride) => {
    const to = new Float32Array(values.length);
    for (let line = 0; line < lines; line++)
      for (let n = 0; n < length; n++) {
        let v = values[line * stride + n * step];
        for (let d = -reach; d <= reach; d++)
          v = pick(
            v,
            values[line * stride + clamp(n + d, 0, length - 1) * step],
          );
        to[line * stride + n * step] = v;
      }
    return to;
  };
  return along(along(from, 1, h, w, w), w, w, h, 1);
}
/** 쇠의 흰 빛은 색이 옅어 유리로 잘못 읽힌다. 쇠에 둘러싸인 좁은 틈을 쇠로 메운다. */
function fillShine(metal, w, h, reach) {
  const closed = spread(
    spread(metal, Math.max, w, h, reach),
    Math.min,
    w,
    h,
    reach,
  );
  return metal.map((m, i) => Math.max(m, closed[i]));
}
/** 끈의 보푸라기에 묻은 바탕색은 쇠로 잘못 읽힌다. 두께가 있는 쇠만 남긴다. */
function dropFuzz(metal, w, h, reach) {
  const thick = spread(
    spread(metal, Math.min, w, h, reach),
    Math.max,
    w,
    h,
    reach * 6,
  );
  return metal.map((m, i) => Math.min(m, thick[i]));
}

/** 회색 바탕의 유리. 밝은 곳은 흰 빛, 어두운 곳은 검은 그늘, 색이 있는 쇠고리는 그대로 남긴다. */
function keyGrey(photo) {
  const { data, w, h } = photo;
  const at = backdrop(photo);
  const [r0, g0, b0] = at(w / 2, h / 2);
  if (Math.max(r0, g0, b0) - Math.min(r0, g0, b0) > 14)
    throw new Error("회색 바탕이 아니다");
  const level = (r0 + g0 + b0) / 3;
  if (level < 90 || level > 170)
    throw new Error(`바탕이 가운데 회색이 아니다: ${Math.round(level)}`);
  const light = new Float32Array(w * h);
  const metal = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const c = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
    const base = at(i % w, (i / w) | 0);
    light[i] = (c[0] + c[1] + c[2] - base[0] - base[1] - base[2]) / 3;
    metal[i] = clamp((Math.max(...c) - Math.min(...c) - 22) / 34);
  }
  const flat = (i) => Math.abs(light[i]) < 9 && metal[i] < 0.2;
  const outside = silhouette(flat, w, h);
  openHoles(outside, flat, metal, w, h);
  const shiny = fillShine(metal, w, h, Math.round(w / 80));
  const shade = new Float32Array(w * h * 4);
  const mask = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (outside[i]) continue;
    const l = light[i];
    const a = l >= 0 ? clamp(l / (255 - level)) : clamp(-l / level);
    const tone = l >= 0 ? 1 : 0;
    const m = shiny[i];
    for (let c = 0; c < 3; c++)
      shade[i * 4 + c] = tone * (1 - m) + (data[i * 3 + c] / 255) * m;
    shade[i * 4 + 3] = Math.max(a * (1 - m), m);
    // 가장자리로 갈수록 유리가 두꺼워 색이 짙다.
    mask[i] = (1 - m) * clamp(0.62 + (l < 0 ? a * 0.5 : 0));
  }
  return { rgba: shade, mask, w, h };
}
/** 흰 끈의 결을 그늘과 빛으로 바꾼다. 색이 있는 쇠고리는 그대로 남긴다. */
function shadeOf({ rgba, w, h }) {
  const lum = new Float32Array(w * h);
  const metal = new Float32Array(w * h);
  const seen = [];
  for (let i = 0; i < w * h; i++) {
    const [r, g, b, a] = rgba.subarray(i * 4, i * 4 + 4);
    lum[i] = (r + g + b) / 3;
    metal[i] = clamp((Math.max(r, g, b) - Math.min(r, g, b) - 0.14) / 0.12);
    if (a > 0.9 && metal[i] < 0.2) seen.push(lum[i]);
  }
  const middle = median(seen) || 0.7;
  const shiny = dropFuzz(fillShine(metal, w, h, 4), w, h, 4);
  const shade = new Float32Array(w * h * 4);
  const mask = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const a = rgba[i * 4 + 3];
    const m = shiny[i];
    const dark = lum[i] < middle;
    const depth = dark
      ? 1 - lum[i] / middle
      : ((lum[i] - middle) / (1 - middle + 0.01)) * 0.55;
    for (let c = 0; c < 3; c++)
      shade[i * 4 + c] = (dark ? 0 : 1) * (1 - m) + rgba[i * 4 + c] * m;
    shade[i * 4 + 3] = a * (depth * (1 - m) + m);
    mask[i] = a * (1 - m);
  }
  return { rgba: shade, mask, w, h };
}

/** 물건이 닿는 자리와 걸리는 점. `solid` 는 자리마다 얼마나 찼는지(0~1)다. */
function measure(solid, w, h, kind) {
  const full = (x, y) => solid[y * w + x] > 0.4;
  let [left, top, right, bottom] = [w, h, -1, -1];
  // 티끌에 속지 않게 한 줄에 네 칸 넘게 찬 곳만 센다.
  for (let y = 0; y < h; y++) {
    let count = 0;
    for (let x = 0; x < w; x++) if (full(x, y)) count++;
    if (count > 4) {
      top = Math.min(top, y);
      bottom = y;
    }
  }
  for (let x = 0; x < w; x++) {
    let count = 0;
    for (let y = 0; y < h; y++) if (full(x, y)) count++;
    if (count > 4) {
      left = Math.min(left, x);
      right = x;
    }
  }
  if (right < 0) throw new Error("물건을 찾지 못했다");
  const box = { left, top, right, bottom };
  const down = (x, from, want) => {
    let y = from;
    while (y < bottom && full(x, y) !== want) y++;
    return y;
  };
  if (kind === "ring") {
    const cx = (left + right) / 2;
    const cy = (top + bottom) / 2;
    const outer = (right - left + bottom - top) / 4;
    // 옆과 아래에서 선의 굵기를 잰다. 위에는 여닫는 곳이 있을 수 있다.
    const wires = [];
    for (const angle of [0, 30, 60, 90, 120, 150, 180]) {
      const rad = (angle * Math.PI) / 180;
      let d = outer;
      const inside = () =>
        full(
          clamp(Math.round(cx + Math.cos(rad) * d), 0, w - 1),
          clamp(Math.round(cy + Math.sin(rad) * d), 0, h - 1),
        );
      while (d > outer * 0.6 && !inside()) d--;
      const start = d;
      while (d > outer * 0.6 && inside()) d--;
      wires.push(start - d);
    }
    const wire = median(wires);
    return {
      box,
      hook: { x: cx, y: cy - outer + wire },
      loop: { x: cx, y: cy, r: outer - wire / 2 },
    };
  }
  // 맨 위 작은 고리의 가운데. 말처럼 고리보다 높은 데가 있어도 둘러싸인 구멍 가운데 가장 위의 것을 쓴다.
  const outside = silhouette((i) => solid[i] <= 0.5, w, h);
  const seen = new Uint8Array(w * h);
  const least = (bottom - top) ** 2 * 0.001;
  for (let y = top; y < top + (bottom - top) * 0.35; y++)
    for (let x = left; x <= right; x++) {
      const start = y * w + x;
      if (seen[start] || outside[start] || full(x, y)) continue;
      const hole = [start];
      seen[start] = 1;
      let sumX = 0;
      let sumY = 0;
      for (let n = 0; n < hole.length; n++) {
        const i = hole[n];
        sumX += i % w;
        sumY += (i / w) | 0;
        for (const next of [i - 1, i + 1, i - w, i + w])
          if (!seen[next] && !outside[next] && solid[next] <= 0.5) {
            seen[next] = 1;
            hole.push(next);
          }
      }
      if (hole.length > least)
        return {
          box,
          hook: { x: sumX / hole.length, y: sumY / hole.length },
          found: true,
        };
    }
  // 구멍이 막혀 보이면 가운데 위에서 조금 내려온 점을 쓴다.
  return {
    box,
    hook: { x: (left + right) / 2, y: top + (bottom - top) * 0.05 },
    found: false,
  };
}

const toPng = (rgba, w, h) =>
  sharp(Buffer.from(rgba.map((v) => Math.round(clamp(v) * 255))), {
    raw: { width: w, height: h, channels: 4 },
  });

/**
 * 사진 한 장을 잘라 넣고 `hang.json` 의 한 줄을 돌려준다.
 * @param size { kind, width, length } 상품의 실제 크기(mm)
 * @param color 색을 입히는 상품의 첫 색. 비우면 사진 그대로다.
 */
export async function cutCharm(
  input,
  id,
  size,
  { color, out = "public/sample", file = id } = {},
) {
  const photo = await pixels(input);
  const [r, g, b] = backdrop(photo)(photo.w / 2, photo.h / 2);
  const grey = Math.max(r, g, b) - Math.min(r, g, b) < 14;
  let cut = grey ? keyGrey(photo) : keyColor(photo);
  if (!grey && color) cut = { ...shadeOf(cut), solid: cut.rgba };
  const { w, h } = cut;
  const solid = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++)
    solid[i] = Math.max(
      cut.solid ? cut.solid[i * 4 + 3] : cut.rgba[i * 4 + 3],
      cut.mask?.[i] ?? 0,
    );
  const { box, hook, loop, found } = measure(solid, w, h, size.kind);

  // 실제 길이로 비율을 잡고 둘레에 5% 를 비운 정사각형으로 다시 자른다.
  const px =
    size.kind === "ring"
      ? size.width / (box.right - box.left)
      : size.length / (box.bottom - hook.y);
  const inner = Math.max(box.right - box.left, box.bottom - box.top);
  const side = Math.round(inner / 0.9);
  const left = Math.round((box.left + box.right - side) / 2);
  const top = Math.round((box.top + box.bottom - side) / 2);
  const square = (rgba) =>
    toPng(rgba, w, h)
      .png()
      .toBuffer()
      .then((png) => {
        const pad = side;
        return sharp(png)
          .extend({
            top: pad,
            bottom: pad,
            left: pad,
            right: pad,
            background: "#0000",
          })
          .png()
          .toBuffer();
      })
      .then((png) =>
        sharp(png)
          .extract({
            left: left + side,
            top: top + side,
            width: side,
            height: side,
          })
          .png()
          .toBuffer(),
      )
      .then((png) => sharp(png).resize(OUT, OUT).png().toBuffer());
  const save = async (png, name) => {
    await sharp(png)
      .webp({ quality: 88, alphaQuality: 92 })
      .toFile(`${out}/${name}.webp`);
    await sharp(png)
      .resize(THUMB, THUMB)
      .webp({ quality: 84, alphaQuality: 90 })
      .toFile(`${out}/${name}-s.webp`);
  };

  const shade = await square(cut.rgba);
  if (cut.mask) {
    if (!color) throw new Error(`${id}: 색을 입히는 사진인데 상품에 색이 없다`);
    const paint = (hex) => {
      const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      const rgba = new Float32Array(w * h * 4);
      for (let i = 0; i < w * h; i++) rgba.set([...c, cut.mask[i]], i * 4);
      return square(rgba);
    };
    await save(await paint("#ffffff"), `${file}-mask`);
    await save(shade, `${file}-shade`);
    await save(
      await sharp(await paint(color))
        .composite([{ input: shade }])
        .png()
        .toBuffer(),
      file,
    );
  } else await save(shade, file);

  const at = (x, y) => ({
    x: +((x - left) / side).toFixed(4),
    y: +((y - top) / side).toFixed(4),
  });
  return {
    found: found !== false,
    place: {
      side: +(side * px).toFixed(1),
      ...at(hook.x, hook.y),
      ...(loop
        ? { loop: { ...at(loop.x, loop.y), r: +(loop.r / side).toFixed(4) } }
        : {}),
      ...(size.kind === "tag"
        ? {
            mark: {
              ...at(
                (box.left + box.right) / 2,
                hook.y + (box.bottom - hook.y) * 0.57,
              ),
              size: +(((box.right - box.left) / side) * 0.42).toFixed(4),
            },
          }
        : {}),
    },
  };
}

export function savePlaces(added) {
  const places = existsSync(PLACES)
    ? JSON.parse(readFileSync(PLACES, "utf8"))
    : {};
  writeFileSync(
    PLACES,
    JSON.stringify({ ...places, ...added }, null, 2) + "\n",
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [input, id] = process.argv.slice(2);
  if (!input || !id)
    throw new Error("사용법: pnpm charms:cut <사진> <상품 id>");
  if (!existsSync(PLACES)) writeFileSync(PLACES, "{}\n");
  const { items } = await import("../src/lib/sample-shop/items.ts");
  const item = items.find((entry) => entry.id === id);
  if (!item?.hang) throw new Error(`${id} 는 거는 상품이 아니다`);
  const color = item.hang.tint ? item.swatches?.[0]?.color : undefined;
  const { place, found } = await cutCharm(input, id, item.hang, { color });
  savePlaces({ [item.hang.place ?? id]: place });
  console.log(
    id,
    place,
    found ? "" : "작은 고리의 구멍이 막혀 보인다. 걸리는 점을 눈으로 확인할 것",
  );
}
