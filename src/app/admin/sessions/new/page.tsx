import { requireStaff } from "@/lib/member";
import { isoToKstInputs } from "@/lib/format";
import { AdminHeader } from "../../AdminHeader";
import { SessionForm } from "../SessionForm";
import { loadFormOptions } from "../data";

export default async function NewSessionPage() {
  const { supabase } = await requireStaff();
  const { categories, groups } = await loadFormOptions(supabase);
  const today = isoToKstInputs(new Date().toISOString()).date;

  return (
    <>
      <AdminHeader title="새 훈련 일정" back="/admin/sessions" />
      <main className="w-full max-w-[640px] px-6 lg:px-10">
        <SessionForm
          categories={categories}
          groups={groups}
          initial={{ title: "", categoryId: "", details: "", groupValues: {}, location: "", date: today, time: "", cancelled: false }}
        />
      </main>
    </>
  );
}
