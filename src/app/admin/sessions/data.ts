import type { MemberContext } from "@/lib/member";

/** 폼에서 쓰는 분류(보관 안 된 것)와 그룹 목록 */
export async function loadFormOptions(supabase: NonNullable<MemberContext>["supabase"], keepCategoryId?: string) {
  const [{ data: cats }, { data: groups }] = await Promise.all([
    supabase.from("training_categories").select("id, name, archived_at").order("sort_order"),
    supabase.from("groups").select("id, name").order("sort_order"),
  ]);
  return {
    // 보관된 분류는 숨기되, 이 훈련에 이미 쓰인 분류는 남긴다
    categories: (cats ?? []).filter((c) => !c.archived_at || c.id === keepCategoryId).map(({ id, name }) => ({ id, name })),
    groups: groups ?? [],
  };
}
