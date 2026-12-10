"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createSession(formData: FormData) {
  const title = formData.get("title") as string;
  const location = formData.get("location") as string;
  const startsAtLocal = formData.get("starts_at") as string; // "YYYY-MM-DDTHH:mm", KST로 간주

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    throw new Error("로그인이 필요합니다");
  }

  const startsAt = new Date(`${startsAtLocal}:00+09:00`).toISOString();

  const { error } = await supabase.from("training_sessions").insert({
    title,
    location,
    starts_at: startsAt,
    created_by: data.user.id,
  });

  if (error) {
    const message =
      error.code === "42501" ? "운영진만 일정을 등록할 수 있습니다" : error.message;
    redirect(`/admin/sessions/new?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/admin/sessions");
  redirect("/admin/sessions");
}
