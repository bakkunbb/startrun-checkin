import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/member";
import { isoToKstInputs } from "@/lib/format";
import { AdminHeader } from "../../../AdminHeader";
import { SessionForm } from "../../SessionForm";
import { makeSessionRepository } from "@/features/sessions/data/supabaseSessionRepository";
import { selectableCategories } from "@/features/sessions/domain/sessionInput";

export default async function EditSessionPage({ params }: PageProps<"/admin/sessions/[id]/edit">) {
  const { id } = await params;
  const { supabase } = await requireStaff();

  const repo = makeSessionRepository(supabase);
  const s = await repo.findForEdit(id);
  if (!s) notFound();
  const [allCategories, groups] = await Promise.all([repo.listCategories(), repo.listGroups()]);
  const categories = selectableCategories(allCategories, s.categoryId);
  const { date, time } = isoToKstInputs(s.startsAt);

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
            categoryId: s.categoryId,
            details: s.details,
            groupValues: s.groupValues,
            location: s.location,
            date,
            time,
            cancelled: s.cancelled,
          }}
        />
      </main>
    </>
  );
}
