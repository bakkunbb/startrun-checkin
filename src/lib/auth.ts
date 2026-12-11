import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** 로그인·가입 화면용: 이미 로그인했으면 첫 화면(/)으로 보낸다 */
export async function redirectIfSignedIn() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (data.user) redirect("/");
  return supabase;
}
