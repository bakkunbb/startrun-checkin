import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/member";
import { isoToKstInputs } from "@/lib/format";
import { AdminHeader } from "../../../AdminHeader";
import { SessionForm } from "../../SessionForm";
import { loadFormOptions } from "../../data";

export default async function EditSessionPage({ params }: PageProps<"/admin/sessions/[id]/edit">) {
  const { id } = await params;
  const { supabase } = await requireStaff();

  const [{ data: s }, { data: detail }, { data: values }] = await Promise.all([
    supabase.from("training_sessions").select("id, starts_at, location, title, category_id, cancelled_at").eq("id", id).maybeSingle(),
    supabase.from("session_details").select("details").eq("session_id", id).maybeSingle(),
    supabase.from("session_group_values").select("group_id, value").eq("session_id", id),
  ]);
  if (!s) notFound();
  const { categories, groups } = await loadFormOptions(supabase, s.category_id);
  const { date, time } = isoToKstInputs(s.starts_at);

  return (
    <>
      <AdminHeader title="훈련 일정 수정" back="/admin/sessions" />
      <main className="w-full max-w-[640px] px-5 lg:px-10">
        <SessionForm
          categories={categories}
          groups={groups}
          initial={{
            id: s.id,
            title: s.title,
            categoryId: s.category_id,
            details: detail?.details ?? "",
            groupValues: Object.fromEntries((values ?? []).map((v) => [v.group_id, v.value])),
            location: s.location,
            date,
            time,
            cancelled: !!s.cancelled_at,
          }}
        />
      </main>
    </>
  );
}
