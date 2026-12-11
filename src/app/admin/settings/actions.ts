"use server";

import { revalidatePath } from "next/cache";
import { getMember } from "@/lib/member";

export type SettingsState = { error?: string; saved?: boolean };

type GroupRow = { id?: string; name: string; min: string; sec: string };
type CategoryRow = { id?: string; name: string };

function parseRows<T>(formData: FormData): T[] | null {
  try {
    return JSON.parse(String(formData.get("rows") ?? "[]")) as T[];
  } catch {
    return null;
  }
}

/**
 * 그룹 전체 저장. 기준 기록이 빠른 순서로 sort_order를 다시 매긴다(자동 배정이 이 순서로 확인).
 * 기준이 빈 그룹은 "상한 없음" — 하나만, 맨 뒤.
 * 지운 그룹의 멤버는 미정이 된다(DB: on delete set null). 이미 배정된 멤버의 그룹은 바뀌지 않는다.
 */
export async function saveGroups(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const staff = await getMember();
  if (!staff?.isStaff) return { error: "운영진만 할 수 있어요." };
  const rows = parseRows<GroupRow>(formData);
  if (!rows) return { error: "입력값을 읽지 못했어요. 새로고침 후 다시 해주세요." };
  if (rows.length === 0) return { error: "그룹이 하나는 있어야 해요." };

  const parsed = [];
  for (const r of rows) {
    const name = r.name.trim();
    if (!name) return { error: "그룹 이름이 빈 줄이 있어요." };
    const blank = !r.min.trim() && !r.sec.trim();
    const min = Number(r.min || 0), sec = Number(r.sec || 0);
    if (!blank && (!Number.isInteger(min) || !Number.isInteger(sec) || sec > 59 || min < 0 || min * 60 + sec <= 0)) {
      return { error: `${name} 그룹의 기준 기록을 다시 확인해 주세요. (분, 초는 0~59)` };
    }
    parsed.push({ id: r.id, name, max: blank ? null : min * 60 + sec });
  }
  if (new Set(parsed.map((p) => p.name)).size !== parsed.length) return { error: "같은 이름의 그룹이 있어요." };
  const open = parsed.filter((p) => p.max === null);
  if (open.length > 1) return { error: "기준 기록을 비울 수 있는 그룹(상한 없음)은 하나뿐이에요." };
  const maxes = parsed.filter((p) => p.max !== null).map((p) => p.max);
  if (new Set(maxes).size !== maxes.length) return { error: "기준 기록이 같은 그룹이 있어요." };

  const ordered = [...parsed].sort((a, b) => (a.max ?? Infinity) - (b.max ?? Infinity));
  const { supabase } = staff;

  const { data: existing } = await supabase.from("groups").select("id");
  const keep = new Set(parsed.filter((p) => p.id).map((p) => p.id));
  const removed = (existing ?? []).map((g) => g.id).filter((id) => !keep.has(id));
  if (removed.length) {
    const { error } = await supabase.from("groups").delete().in("id", removed);
    if (error) return { error: "그룹을 지우지 못했어요." };
  }

  // 이름을 서로 바꾸는 경우(A↔B) 겹치지 않게 먼저 임시 이름으로
  for (const p of ordered.filter((p) => p.id)) {
    await supabase.from("groups").update({ name: `__${p.id}` }).eq("id", p.id!);
  }
  for (const [i, p] of ordered.entries()) {
    const values = { name: p.name, max_10k_s: p.max, sort_order: i + 1 };
    const { error } = p.id
      ? await supabase.from("groups").update(values).eq("id", p.id)
      : await supabase.from("groups").insert(values);
    if (error) return { error: `${p.name} 그룹을 저장하지 못했어요.` };
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/signup");
  return { saved: true };
}

/** 훈련 분류 전체 저장. 훈련에 쓰인 분류는 지우지 않고 숨긴다(지난 통계 보존) */
export async function saveCategories(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const staff = await getMember();
  if (!staff?.isStaff) return { error: "운영진만 할 수 있어요." };
  const rows = parseRows<CategoryRow>(formData);
  if (!rows) return { error: "입력값을 읽지 못했어요. 새로고침 후 다시 해주세요." };
  const parsed = rows.map((r) => ({ id: r.id, name: r.name.trim() }));
  if (parsed.length === 0) return { error: "분류가 하나는 있어야 해요." };
  if (parsed.some((p) => !p.name)) return { error: "분류 이름이 빈 줄이 있어요." };
  if (new Set(parsed.map((p) => p.name)).size !== parsed.length) return { error: "같은 이름의 분류가 있어요." };

  const { supabase } = staff;
  const { data: all } = await supabase.from("training_categories").select("id, name, archived_at");
  const keep = new Set(parsed.filter((p) => p.id).map((p) => p.id));

  // 목록에서 뺀 분류: 쓰인 적 없으면 삭제, 쓰였으면 숨김
  for (const c of (all ?? []).filter((c) => !c.archived_at && !keep.has(c.id))) {
    const { count } = await supabase.from("training_sessions").select("id", { count: "exact", head: true }).eq("category_id", c.id);
    const { error } = count
      ? await supabase.from("training_categories").update({ archived_at: new Date().toISOString() }).eq("id", c.id)
      : await supabase.from("training_categories").delete().eq("id", c.id);
    if (error) return { error: `${c.name} 분류를 정리하지 못했어요.` };
  }

  for (const p of parsed.filter((p) => p.id)) {
    await supabase.from("training_categories").update({ name: `__${p.id}` }).eq("id", p.id!);
  }
  for (const [i, p] of parsed.entries()) {
    // 숨겨둔 분류와 같은 이름으로 추가하면 그 분류를 다시 꺼낸다
    const hidden = !p.id ? (all ?? []).find((c) => c.archived_at && c.name === p.name) : undefined;
    const id = p.id ?? hidden?.id;
    const values = { name: p.name, sort_order: i + 1, archived_at: null };
    const { error } = id
      ? await supabase.from("training_categories").update(values).eq("id", id)
      : await supabase.from("training_categories").insert(values);
    if (error) return { error: `${p.name} 분류를 저장하지 못했어요.` };
  }

  revalidatePath("/admin", "layout");
  return { saved: true };
}
