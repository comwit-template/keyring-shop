"use client";
import type { ReactNode } from "react";
import type { Hang, ProductInput } from "@/lib/commerce";
import { Button } from "@/lib/components/ui/button";
import { Input } from "@/lib/components/ui/input";
import { TextField } from "@/lib/components/ui/text-field";
import { ImageField } from "@/services/admin/_components";

const KINDS = [
  { kind: "charm", name: "참" },
  { kind: "ring", name: "고리" },
  { kind: "tag", name: "이름표" },
] as const;
const START: Record<Hang["kind"], Hang> = {
  charm: {
    kind: "charm",
    side: 60,
    x: 0.5,
    y: 0.1,
    width: 26,
    length: 48,
    grams: 10,
  },
  ring: {
    kind: "ring",
    side: 89,
    x: 0.5,
    y: 0.1,
    width: 80,
    length: 80,
    grams: 38,
    loop: { x: 0.5, y: 0.5, r: 0.424 },
  },
  tag: {
    kind: "tag",
    side: 52,
    x: 0.5,
    y: 0.12,
    width: 27,
    length: 43,
    grams: 14,
    mark: { x: 0.5, y: 0.59, size: 0.22 },
  },
};

/** 고리에 거는 상품의 크기와 걸리는 점. 첫 상품 이미지 위에 자리를 겹쳐 보여 준다. */
export function HangFields({
  draft,
  onChange,
}: {
  draft: ProductInput;
  onChange(hang: Hang | null): void;
}) {
  const { hang } = draft.detail;
  const [image] = draft.images;
  const set = (patch: Partial<Hang>) => hang && onChange({ ...hang, ...patch });
  return (
    <section className="space-y-3">
      <h3 className="text-title-md">고리에 걸기</h3>
      <div className="flex flex-wrap gap-2">
        <Choice pressed={!hang} onClick={() => onChange(null)}>
          걸지 않는 상품
        </Choice>
        {KINDS.map(({ kind, name }) => (
          <Choice
            key={kind}
            pressed={hang?.kind === kind}
            onClick={() =>
              hang?.kind !== kind &&
              onChange({
                ...START[kind],
                ...(hang?.tint ? { tint: hang.tint } : {}),
              })
            }
          >
            {name}
          </Choice>
        ))}
      </div>
      {hang && (
        <>
          <p className="text-body-sm text-muted-foreground">
            첫 상품 이미지는 바탕을 지운 정사각형이어야 합니다. 사진 한 변의
            실제 길이가 맞아야 벽과 고리, 가방 위에서 다른 참과 크기 비율이
            맞습니다.
          </p>
          <div className="flex flex-wrap gap-5">
            {image && (
              <div className="relative size-60 shrink-0 rounded-control bg-[#a9781f]">
                <img
                  src={image.url}
                  width={image.width}
                  height={image.height}
                  alt=""
                  className="size-full object-contain"
                />
                <Dot x={hang.x} y={hang.y} />
                {hang.loop && (
                  <span
                    aria-hidden="true"
                    className="absolute -translate-1/2 rounded-full border border-primary"
                    style={{
                      left: `${hang.loop.x * 100}%`,
                      top: `${hang.loop.y * 100}%`,
                      width: `${hang.loop.r * 200}%`,
                      height: `${hang.loop.r * 200}%`,
                    }}
                  />
                )}
                {hang.mark && <Dot x={hang.mark.x} y={hang.mark.y} />}
              </div>
            )}
            <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-3">
              <Field
                label="사진 한 변 (mm)"
                value={hang.side}
                step={0.1}
                min={1}
                max={600}
                onChange={(side) => set({ side })}
              />
              <Field
                label="가로 (mm)"
                value={hang.width}
                min={1}
                max={600}
                onChange={(width) => set({ width })}
              />
              <Field
                label="세로 (mm)"
                value={hang.length}
                min={1}
                max={600}
                onChange={(length) => set({ length })}
              />
              <Field
                label="무게 (g)"
                value={hang.grams}
                max={2000}
                onChange={(grams) => set({ grams })}
              />
              <Percent
                label="걸리는 점 가로 (%)"
                value={hang.x}
                onChange={(x) => set({ x })}
              />
              <Percent
                label="걸리는 점 세로 (%)"
                value={hang.y}
                onChange={(y) => set({ y })}
              />
              {hang.loop && (
                <Percent
                  label="참이 걸리는 원의 반지름 (%)"
                  value={hang.loop.r}
                  onChange={(r) =>
                    hang.loop && set({ loop: { ...hang.loop, r } })
                  }
                />
              )}
              {hang.mark && (
                <>
                  <Percent
                    label="글자 세로 (%)"
                    value={hang.mark.y}
                    onChange={(y) =>
                      hang.mark && set({ mark: { ...hang.mark, y } })
                    }
                  />
                  <Percent
                    label="글자 크기 (%)"
                    value={hang.mark.size}
                    onChange={(size) =>
                      hang.mark && set({ mark: { ...hang.mark, size } })
                    }
                  />
                </>
              )}
            </div>
          </div>
          {hang.kind === "charm" && <Tint hang={hang} onChange={onChange} />}
        </>
      )}
    </section>
  );
}

function Tint({ hang, onChange }: { hang: Hang; onChange(hang: Hang): void }) {
  if (hang.tint)
    return (
      <div className="flex items-end gap-3">
        {[hang.tint.mask, hang.tint.shade].map((image) => (
          <img
            key={image.url}
            src={image.thumb ?? image.url}
            width={image.width}
            height={image.height}
            alt=""
            className="size-20 rounded-control bg-muted object-contain"
          />
        ))}
        <ImageField
          label="그늘과 빛 사진"
          onImage={(shade) =>
            hang.tint && onChange({ ...hang, tint: { ...hang.tint, shade } })
          }
        />
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => {
            const { tint: _tint, ...rest } = hang;
            onChange(rest);
          }}
        >
          색 입히기 끄기
        </Button>
      </div>
    );
  return (
    <ImageField
      label="옵션 색을 화면에서 입히기"
      helperText="물들일 곳만 흰색으로 남긴 투명한 사진입니다. 아래 「옵션별 색과 사진」의 색을 그대로 입힙니다. 올린 다음 그늘과 빛 사진을 바꿔 주세요."
      onImage={(mask) => onChange({ ...hang, tint: { mask, shade: mask } })}
    />
  );
}

const Dot = ({ x, y }: { x: number; y: number }) => (
  <span
    aria-hidden="true"
    className="absolute size-3 -translate-1/2 rounded-full border-2 border-background bg-primary"
    style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
  />
);
function Choice({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick(): void;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant={pressed ? "default" : "outline"}
      aria-pressed={pressed}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
function Field({
  label,
  value,
  min = 0,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max: number;
  step?: number;
  onChange(value: number): void;
}) {
  return (
    <TextField label={label}>
      <Input
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (Number.isFinite(next))
            onChange(Math.min(max, Math.max(min, next)));
        }}
      />
    </TextField>
  );
}
const Percent = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange(value: number): void;
}) => (
  <Field
    label={label}
    value={+(value * 100).toFixed(1)}
    step={0.1}
    max={100}
    onChange={(next) => onChange(+(next / 100).toFixed(4))}
  />
);
