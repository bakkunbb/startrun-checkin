import { redirect } from "next/navigation";
import { getMember } from "@/lib/member";
import { createClient } from "@/lib/supabase/server";

/**
 * 로그인·가입 화면용: 이미 로그인했으면 첫 화면(/)으로 보낸다.
 * 토큰만 보면 삭제된 계정이 /login ↔ / 를 맴돌 수 있어 프로필까지 확인하는 getMember로 판단한다
 */
export async function redirectIfSignedIn() {
  if (await getMember()) redirect("/");
  return createClient();
}
