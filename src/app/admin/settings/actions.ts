"use server";

import { revalidatePath } from "next/cache";
import { makeSettingsRepository } from "@/features/settings/data/supabaseSettingsRepository";
import type { CategoryInput, GroupInput } from "@/features/settings/domain/types";
import { saveCategories as saveCategoryList } from "@/features/settings/domain/usecases/saveCategories";
import { saveGroups as saveGroupList } from "@/features/settings/domain/usecases/saveGroups";
import { getMember } from "@/lib/member";

export type SettingsState = { error?: string; saved?: boolean };

function parseRows<T>(formData: FormData): T[] | null {
  try {
    return JSON.parse(String(formData.get("rows") ?? "[]")) as T[];
  } catch {
    return null;
  }
}

export async function saveGroups(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const staff = await getMember();
  if (!staff?.isStaff) return { error: "운영진만 할 수 있어요." };
  const rows = parseRows<GroupInput>(formData);
  if (!rows) return { error: "입력값을 읽지 못했어요. 새로고침 후 다시 해주세요." };

  const { error } = await saveGroupList(makeSettingsRepository(staff.supabase), rows);
  if (error) return { error };

  revalidatePath("/admin", "layout");
  revalidatePath("/signup");
  return { saved: true };
}

export async function saveCategories(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const staff = await getMember();
  if (!staff?.isStaff) return { error: "운영진만 할 수 있어요." };
  const rows = parseRows<CategoryInput>(formData);
  if (!rows) return { error: "입력값을 읽지 못했어요. 새로고침 후 다시 해주세요." };

  const { error } = await saveCategoryList(makeSettingsRepository(staff.supabase), rows);
  if (error) return { error };

  revalidatePath("/admin", "layout");
  return { saved: true };
}
