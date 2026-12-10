"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function setRsvp(sessionId: string, status: "going" | "not_going") {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    throw new Error("로그인이 필요합니다");
  }

  const { error } = await supabase
    .from("rsvps")
    .upsert(
      { session_id: sessionId, member_id: data.user.id, status },
      { onConflict: "session_id,member_id" }
    );

  if (error) {
    if (error.code === "42501") {
      throw new Error("정회원만 참여를 선택할 수 있습니다");
    }
    throw new Error(error.message);
  }

  revalidatePath("/sessions");
}
