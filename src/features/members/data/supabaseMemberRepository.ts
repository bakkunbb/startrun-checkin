// MemberRepository의 Supabase 구현. DB 행 모양은 이 파일 밖으로 나가지 않는다.
// 연결은 로그인한 사용자별(RLS)이므로 요청마다 만든다
import type { SupabaseClient } from "@supabase/supabase-js";
import { authErrorMessage } from "@/lib/auth-errors";
import type { Database } from "@/lib/supabase/database.types";
import type { MemberRepository } from "../domain/repository";
import type { DuesStatus, Member } from "../domain/types";

const MEMBER_COLUMNS = "id, name, group_id, pb_10k_s, groups(name)";

type MemberRow = { id: string; name: string; group_id: string | null; pb_10k_s: number | null; groups: { name: string } | null };

const toMember = (r: MemberRow): Member => ({
  id: r.id,
  name: r.name,
  groupId: r.group_id,
  groupName: r.groups?.name ?? null,
  pb10kS: r.pb_10k_s,
});

export function makeMemberRepository(db: SupabaseClient<Database>): MemberRepository {
  return {
    async signUp({ name, email, password, bests, redirectTo }) {
      const { data, error } = await db.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectTo,
          // DB의 handle_new_user()가 이 값으로 프로필을 만들고 그룹을 자동 배정한다
          data: { name, pb_10k_s: bests.k10, pb_half_s: bests.half, pb_full_s: bests.full },
        },
      });
      if (error) return { ok: false, error: authErrorMessage(error) };
      // 이메일 인증을 켜둔 상태에서 이미 있는 이메일로 가입하면 오류 없이 빈 계정이 온다
      if (data.user && data.user.identities?.length === 0) return { ok: false, error: "이미 가입된 이메일이에요. 로그인해 주세요." };
      return { ok: true, signedIn: !!data.session };
    },

    async listMembers() {
      const { data } = await db.from("profiles").select(MEMBER_COLUMNS).eq("role", "member").order("name");
      return (data ?? []).map(toMember);
    },

    async findMember(id) {
      const { data } = await db.from("profiles").select(MEMBER_COLUMNS).eq("id", id).eq("role", "member").maybeSingle();
      return data ? toMember(data) : null;
    },

    async listDues(quarters, memberId) {
      let query = db.from("dues_payments").select("member_id, quarter, status").in("quarter", quarters);
      if (memberId) query = query.eq("member_id", memberId);
      const { data } = await query;
      return (data ?? []).map((d) => ({ memberId: d.member_id, quarter: d.quarter, status: d.status as DuesStatus }));
    },

    async listGroups() {
      const { data } = await db.from("groups").select("id, name").order("sort_order");
      return data ?? [];
    },

    async listGroupThresholds() {
      const { data } = await db.from("groups").select("name, max_10k_s, sort_order").order("sort_order");
      return data ?? [];
    },

    async findPersonalBests(memberId) {
      const { data } = await db.from("profiles").select("pb_10k_s, pb_half_s, pb_full_s").eq("id", memberId).maybeSingle();
      return data ? { k10: data.pb_10k_s, half: data.pb_half_s, full: data.pb_full_s } : null;
    },

    async updatePersonalBests(memberId, { k10, half, full }) {
      const { error } = await db.from("profiles").update({ pb_10k_s: k10, pb_half_s: half, pb_full_s: full }).eq("id", memberId);
      return !error;
    },

    async setGroup(memberId, groupId) {
      const { error } = await db.from("profiles").update({ group_id: groupId }).eq("id", memberId);
      return !error;
    },
  };
}
