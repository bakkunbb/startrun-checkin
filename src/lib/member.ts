import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type MemberContext = Awaited<ReturnType<typeof loadMember>>;

async function loadMember() {
  const supabase = await createClient();
  // 토큰 서명만 검증한다(Auth 서버 왕복 없음). 계정 삭제·강제 로그아웃은 토큰이 만료돼야 반영된다
  const { data: auth } = await supabase.auth.getClaims();
  const claims = auth?.claims;
  if (!claims) return null;
  const userId = claims.sub;

  const [{ data: profile }, { data: isActive }] = await Promise.all([
    supabase.from("profiles").select("id, name, role, group_id, must_change_password, groups(name)").eq("id", userId).single(),
    supabase.rpc("is_active_member"),
  ]);
  if (!profile) return null;

  const isStaff = profile.role === "staff";
  return {
    supabase,
    userId,
    email: claims.email ?? "",
    name: profile.name,
    groupId: profile.group_id,
    groupName: profile.groups?.name ?? null,
    isStaff,
    /** 임시 비밀번호를 쓰는 중 */
    mustChangePassword: profile.must_change_password,
    isActive: isActive === true,
    /** 훈련 내용·참석·체크인을 쓸 수 있는지 (정회원 또는 운영진) */
    canTrain: isStaff || isActive === true,
    gradeLabel: isStaff ? "운영진" : isActive ? "정회원" : "준회원",
  };
}

/** 한 요청 안에서는 한 번만 읽는다 */
export const getMember = cache(loadMember);

/** 로그인한 회원 정보. 로그인 안 했으면 로그인 화면으로 */
export async function requireMember(next?: string) {
  const member = await getMember();
  if (!member) redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  return member;
}

/** 운영진 전용 화면. 운영진이 아니면 회원 화면으로 */
export async function requireStaff() {
  const member = await requireMember();
  if (!member.isStaff) redirect("/sessions");
  if (member.mustChangePassword) redirect("/password");
  return member;
}
