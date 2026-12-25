// 공유 이미지와 앱 아이콘에 고리를 그린다. 걸리는 점과 크기는 사이트와 같은 hang.json 에서 읽고, 자리는 src/lib/ring.ts 의 ringSpots 와 같다.
export async function drawRing(at, { ring, charms, mm }) {
  const places = await (
    await fetch("../../src/lib/sample-shop/hang.json")
  ).json();
  const add = (id, x, y, turn, z) => {
    const { side, x: hx, y: hy } = places[id];
    const img = new Image();
    img.src = `../../public/sample/${id}.webp`;
    Object.assign(img.style, {
      position: "absolute",
      width: `${side * mm}px`,
      left: `${(x - hx * side) * mm}px`,
      top: `${(y - hy * side) * mm}px`,
      transformOrigin: `${hx * 100}% ${hy * 100}%`,
      rotate: `${turn}deg`,
      zIndex: z,
      filter: "drop-shadow(0 6px 7px rgb(40 24 0 / 36%))",
    });
    at.append(img);
  };
  const { side, x, y, loop } = places[ring];
  add(ring, 0, 0, 0, 0);
  const r = loop.r * side;
  const step = Math.min((15.5 / r) * (180 / Math.PI), 148 / charms.length);
  const middle = (charms.length - 1) / 2;
  charms.forEach((id, i) => {
    const angle = (i - middle) * step;
    const rad = (angle * Math.PI) / 180;
    add(
      id,
      (loop.x - x) * side + Math.sin(rad) * r,
      (loop.y - y) * side + Math.cos(rad) * r,
      -angle * 0.16,
      10 - Math.abs(i - middle),
    );
  });
  await Promise.all([...document.images].map((image) => image.decode()));
  document.body.dataset.ready = "true";
}
