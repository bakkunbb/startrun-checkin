import Link from "next/link";
import { makeSettingsRepository } from "@/features/settings/data/supabaseSettingsRepository";
import { getSettings } from "@/features/settings/domain/usecases/getSettings";
import { requireStaff } from "@/lib/member";
import { AdminHeader } from "../AdminHeader";
import { CategoriesForm, GroupsForm } from "./SettingsForms";

export default async function SettingsPage() {
  const { supabase } = await requireStaff();
  const { groups, categories } = await getSettings(makeSettingsRepository(supabase));

  return (
    <>
      <AdminHeader title="그룹 · 분류 설정" />
      <main className="grid grid-cols-1 gap-6 px-5 lg:grid-cols-2 lg:items-start lg:px-10">
        <section className="rounded-card border border-line bg-card p-4">
          <h2 className="text-title font-strong">그룹</h2>
          <p className="mb-4 mt-1 text-caption text-muted">가입할 때 10km 기록으로 자동 배정돼요.</p>
          <GroupsForm
            initial={groups.map((g) => ({
              key: g.id,
              id: g.id,
              name: g.name,
              min: g.max10kS ? String(Math.floor(g.max10kS / 60)) : "",
              sec: g.max10kS ? String(g.max10kS % 60) : "",
              members: g.members,
            }))}
          />
        </section>
        <section className="rounded-card border border-line bg-card p-4">
          <h2 className="text-title font-strong">훈련 분류</h2>
          <p className="mb-4 mt-1 text-caption text-muted">일정 등록 때 고르고, 멤버의 내 기록에서 분류별 횟수로 쓰여요.</p>
          <CategoriesForm initial={categories.map((c) => ({ key: c.id, ...c }))} />
        </section>
        <Link href="/password" className="flex h-12 items-center justify-center rounded-card border border-line bg-card text-body font-strong text-sub lg:col-span-2">
          비밀번호 변경
        </Link>
      </main>
    </>
  );
}
