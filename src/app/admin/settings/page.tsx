import { requireStaff } from "@/lib/member";
import { AdminHeader } from "../AdminHeader";
import { CategoriesForm, GroupsForm } from "./SettingsForms";

export default async function SettingsPage() {
  const { supabase } = await requireStaff();
  const [{ data: groups }, { data: cats }, { data: profiles }, { data: sessions }] = await Promise.all([
    supabase.from("groups").select("id, name, max_10k_s").order("sort_order"),
    supabase.from("training_categories").select("id, name").is("archived_at", null).order("sort_order"),
    supabase.from("profiles").select("group_id").eq("role", "member"),
    supabase.from("training_sessions").select("category_id"),
  ]);
  const count = <T,>(list: T[] | null, pick: (x: T) => string | null, id: string) => (list ?? []).filter((x) => pick(x) === id).length;

  return (
    <>
      <AdminHeader title="그룹 · 분류 설정" back="/admin/members" />
      <main className="grid grid-cols-1 gap-6 px-6 lg:grid-cols-2 lg:items-start lg:px-10">
        <section className="rounded-[18px] border-[1.5px] border-line bg-card p-5">
          <h2 className="text-[19px] font-black">그룹</h2>
          <p className="mb-4 mt-1 text-[14px] text-muted">가입할 때 10km 기록으로 자동 배정돼요.</p>
          <GroupsForm
            initial={(groups ?? []).map((g) => ({
              key: g.id,
              id: g.id,
              name: g.name,
              min: g.max_10k_s ? String(Math.floor(g.max_10k_s / 60)) : "",
              sec: g.max_10k_s ? String(g.max_10k_s % 60) : "",
              members: count(profiles, (p) => p.group_id, g.id),
            }))}
          />
        </section>
        <section className="rounded-[18px] border-[1.5px] border-line bg-card p-5">
          <h2 className="text-[19px] font-black">훈련 분류</h2>
          <p className="mb-4 mt-1 text-[14px] text-muted">일정 등록 때 고르고, 멤버의 내 기록에서 분류별 횟수로 쓰여요.</p>
          <CategoriesForm
            initial={(cats ?? []).map((c) => ({ key: c.id, id: c.id, name: c.name, used: count(sessions, (s) => s.category_id, c.id) }))}
          />
        </section>
      </main>
    </>
  );
}
