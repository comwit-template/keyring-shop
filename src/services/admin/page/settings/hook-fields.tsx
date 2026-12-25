"use client";
import type { ReactNode } from "react";
import type { ImageAsset } from "@/lib/image";
import type { StorefrontInput } from "@/lib/storefront";
import { Button } from "@/lib/components/ui/button";
import { Input } from "@/lib/components/ui/input";
import { TextField } from "@/lib/components/ui/text-field";
import { ImageField } from "@/services/admin/_components";
import { ProductPicks } from "./product-picks";

type Patch = Partial<StorefrontInput>;
const replace = <T,>(items: T[], index: number, patch: Partial<T>) =>
  items.map((item, i) => (i === index ? { ...item, ...patch } : item));
const without = <T,>(items: T[], index: number) =>
  items.filter((_, i) => i !== index);
/** 완성품에는 주소를 통째로 붙여 넣어도 된다. `r=` 뒤만 남긴다. */
const ringOf = (text: string) => {
  const found = /[?&]r=([^&\s]+)/.exec(text)?.[1];
  return found ? decodeURIComponent(found) : text.trim();
};

/** 첫 화면의 벽, 고리의 한도, 가방, 완성품. */
export function HookFields({
  draft,
  onChange,
}: {
  draft: StorefrontInput;
  onChange(patch: Patch): void;
}) {
  const { wall, ring, bags, sets } = draft;
  return (
    <>
      <Group title="첫 화면의 벽">
        <div className="flex flex-wrap items-end gap-3">
          <Preview
            image={wall.image}
            label="벽 사진"
            onRemove={() => onChange({ wall: { ...wall, image: undefined } })}
          />
          <Preview
            image={wall.mobileImage}
            label="휴대폰 벽 사진"
            onRemove={() =>
              onChange({ wall: { ...wall, mobileImage: undefined } })
            }
          />
        </div>
        <ImageField
          label={wall.image ? "벽 사진 바꾸기" : "벽 사진"}
          helperText="가로 16:9. 못과 참은 화면에서 거니 빈 벽만 찍습니다. 짙은 글자가 읽히게 너무 어둡지 않은 것으로 고르세요."
          onImage={(image) => onChange({ wall: { ...wall, image } })}
        />
        <ImageField
          label={wall.mobileImage ? "휴대폰 벽 사진 바꾸기" : "휴대폰 벽 사진"}
          helperText="세로 9:16. 없으면 가로 사진을 잘라 씁니다."
          onImage={(mobileImage) =>
            onChange({ wall: { ...wall, mobileImage } })
          }
        />
        <ProductPicks
          label="못에 거는 참"
          max={14}
          value={wall.productIds}
          onChange={(productIds) => onChange({ wall: { ...wall, productIds } })}
        />
        <p className="text-body-sm text-muted-foreground">
          윗줄 여덟, 아랫줄 여섯의 차례로 걸립니다. 비우면 참을 등록순으로
          겁니다.
        </p>
      </Group>

      <Group title="고리에 거는 수">
        <div className="grid grid-cols-2 gap-3">
          <TextField label="참 (최대 8개)">
            <NumberInput
              value={ring.max}
              min={1}
              max={8}
              onChange={(max) => onChange({ ring: { ...ring, max } })}
            />
          </TextField>
          <TextField label="이름표 글자 (최대 6자)">
            <NumberInput
              value={ring.letters}
              min={1}
              max={6}
              onChange={(letters) => onChange({ ring: { ...ring, letters } })}
            />
          </TextField>
        </div>
      </Group>

      <Group title="고리를 달아 보는 가방">
        {bags.map((bag, index) => (
          <Card key={bag.image.url + index}>
            <div className="flex gap-4">
              <div className="relative h-48 shrink-0 self-start">
                <img
                  src={bag.image.thumb ?? bag.image.url}
                  width={bag.image.width}
                  height={bag.image.height}
                  alt={bag.name}
                  className="h-48 w-auto rounded-control"
                />
                <span
                  aria-hidden="true"
                  className="absolute size-3 -translate-1/2 rounded-full border-2 border-background bg-primary"
                  style={{ left: `${bag.x * 100}%`, top: `${bag.y * 100}%` }}
                />
              </div>
              <div className="grid flex-1 grid-cols-2 gap-3">
                <TextField label="이름">
                  <Input
                    value={bag.name}
                    maxLength={20}
                    onChange={(event) =>
                      onChange({
                        bags: replace(bags, index, {
                          name: event.target.value,
                        }),
                      })
                    }
                  />
                </TextField>
                <TextField label="사진 가로의 실제 길이 (mm)">
                  <NumberInput
                    value={bag.width}
                    min={50}
                    max={3000}
                    onChange={(width) =>
                      onChange({ bags: replace(bags, index, { width }) })
                    }
                  />
                </TextField>
                <TextField label="거는 점 가로 (%)">
                  <NumberInput
                    value={Math.round(bag.x * 100)}
                    min={0}
                    max={100}
                    onChange={(x) =>
                      onChange({ bags: replace(bags, index, { x: x / 100 }) })
                    }
                  />
                </TextField>
                <TextField label="거는 점 세로 (%)">
                  <NumberInput
                    value={Math.round(bag.y * 100)}
                    min={0}
                    max={100}
                    onChange={(y) =>
                      onChange({ bags: replace(bags, index, { y: y / 100 }) })
                    }
                  />
                </TextField>
              </div>
            </div>
            <Remove
              label={`${bag.name} 빼기`}
              onClick={() => onChange({ bags: without(bags, index) })}
            />
          </Card>
        ))}
        <ImageField
          label="가방 추가"
          helperText="세로 4:5, 정면에서. 가방에는 아무것도 달지 않고 찍습니다. 사진 가로에 담긴 길이를 재야 고리의 크기가 맞습니다."
          disabled={bags.length >= 8}
          onImage={(image) =>
            onChange({
              bags: [
                ...bags,
                { name: "새 가방", image, width: 400, x: 0.5, y: 0.4 },
              ],
            })
          }
        />
      </Group>

      <Group title="완성품">
        {sets.map((set, index) => (
          <Card key={index}>
            <div className="grid grid-cols-2 gap-3">
              <TextField label={`완성품 ${index + 1} 이름`}>
                <Input
                  value={set.name}
                  maxLength={30}
                  onChange={(event) =>
                    onChange({
                      sets: replace(sets, index, { name: event.target.value }),
                    })
                  }
                />
              </TextField>
              <TextField label="한 줄 설명">
                <Input
                  value={set.text}
                  maxLength={80}
                  onChange={(event) =>
                    onChange({
                      sets: replace(sets, index, { text: event.target.value }),
                    })
                  }
                />
              </TextField>
            </div>
            <TextField
              label="고리"
              helperText="내 고리 화면에서 참을 걸고 「보내기」로 복사한 주소를 붙여 넣으세요."
            >
              <Input
                value={set.ring}
                onChange={(event) =>
                  onChange({
                    sets: replace(sets, index, {
                      ring: ringOf(event.target.value),
                    }),
                  })
                }
              />
            </TextField>
            <div className="flex flex-wrap gap-2">
              {bags.map(({ name }) => (
                <Button
                  key={name}
                  type="button"
                  size="sm"
                  variant={set.bag === name ? "default" : "outline"}
                  aria-pressed={set.bag === name}
                  onClick={() =>
                    onChange({ sets: replace(sets, index, { bag: name }) })
                  }
                >
                  {name}
                </Button>
              ))}
            </div>
            <Remove
              label={`${set.name || "완성품"} 빼기`}
              onClick={() => onChange({ sets: without(sets, index) })}
            />
          </Card>
        ))}
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={sets.length >= 12}
          onClick={() =>
            onChange({
              sets: [
                ...sets,
                { name: "", text: "", ring: "", bag: bags[0]?.name ?? "" },
              ],
            })
          }
        >
          완성품 추가
        </Button>
      </Group>
    </>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 border-t border-border pt-6">
      <h3 className="text-title-md">{title}</h3>
      {children}
    </section>
  );
}
const Card = ({ children }: { children: ReactNode }) => (
  <div className="space-y-3 rounded-card border border-border p-4">
    {children}
  </div>
);
const Remove = ({ label, onClick }: { label: string; onClick(): void }) => (
  <Button
    type="button"
    size="sm"
    variant="ghost"
    aria-label={label}
    onClick={onClick}
  >
    빼기
  </Button>
);
function NumberInput({
  value,
  min,
  max,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  onChange(value: number): void;
}) {
  return (
    <Input
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      value={value}
      onChange={(event) => {
        const next = Number(event.target.value);
        if (Number.isFinite(next)) onChange(Math.min(max, Math.max(min, next)));
      }}
    />
  );
}
function Preview({
  image,
  label,
  onRemove,
}: {
  image: ImageAsset | undefined;
  label: string;
  onRemove(): void;
}) {
  if (!image) return null;
  return (
    <div className="space-y-1">
      <img
        src={image.thumb ?? image.url}
        width={image.width}
        height={image.height}
        alt={label}
        className="h-32 w-auto rounded-control"
      />
      <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
        {label} 제거
      </Button>
    </div>
  );
}
