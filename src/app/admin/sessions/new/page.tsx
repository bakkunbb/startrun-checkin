import { requireStaff } from "@/lib/member";
import { isoToKstInputs } from "@/lib/format";
import { AdminHeader } from "../../AdminHeader";
import { SessionForm } from "../SessionForm";
import { makeSessionRepository } from "@/features/sessions/data/supabaseSessionRepository";
import { selectableCategories } from "@/features/sessions/domain/sessionInput";

export default async function NewSessionPage() {
  const { supabase } = await requireStaff();
  const repo = makeSessionRepository(supabase);
  const [allCategories, groups] = await Promise.all([repo.listCategories(), repo.listGroups()]);
  const categories = selectableCategories(allCategories);
  const today = isoToKstInputs(new Date().toISOString()).date;

  return (
    <>
      <AdminHeader title="새 훈련 일정" back="/admin/sessions" />
      <main className="w-full max-w-[640px] px-5 lg:px-10">
        <SessionForm
          categories={categories}
          groups={groups}
          initial={{ title: "", categoryId: "", details: "", groupValues: {}, location: "", date: today, time: "", cancelled: false }}
        />
      </main>
    </>
  );
}
