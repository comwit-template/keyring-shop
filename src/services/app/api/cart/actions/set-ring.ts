"use server";
import { createAction } from "@/lib/utils";
import * as input from "@/lib/commerce";
import { z } from "zod";
import { commerceAction } from "@/server/commerce";
import { cartRepository } from "@/server/repository";
import { requireCustomer } from "@/server/auth";
async function _setRing(key: string, quantity: number): Promise<void> {
  return commerceAction(async () => {
    const actor = await requireCustomer();
    await cartRepository.setRing(
      actor.id,
      input.ringLineSchema.min(1).parse(key),
      z.number().int().min(0).max(99).parse(quantity),
    );
  });
}
export const setRing = createAction(_setRing);
