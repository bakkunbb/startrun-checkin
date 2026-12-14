// DuesRepository의 Supabase 구현. DB 행 모양은 이 파일 밖으로 나가지 않는다.
// 연결은 로그인한 사용자별(RLS)이므로 요청마다 만든다
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { DuesRepository } from "../domain/repository";
import type { DuesStatus, ReviewedDues } from "../domain/types";

/** dues_payments는 profiles를 두 번 참조하므로(회원·처리자) 외래 키를 지정한다 */
const REQUESTER = "profiles!dues_payments_member_id_fkey(name, groups(name))";

type RequesterRow = { name: string; groups: { name: string } | null } | null;

const toRequester = (p: RequesterRow) => ({ memberName: p?.name ?? "", groupName: p?.groups?.name ?? null });

export function makeDuesRepository(db: SupabaseClient<Database>): DuesRepository {
  return {
    async listForMember(memberId, quarters) {
      const { data } = await db.from("dues_payments").select("id, quarter, status, note").eq("member_id", memberId).in("quarter", quarters);
      return (data ?? []).map((d) => ({ ...d, status: d.status as DuesStatus }));
    },

    async isApproved(memberId, quarter) {
      const { data } = await db
        .from("dues_payments")
        .select("id")
        .eq("member_id", memberId)
        .eq("quarter", quarter)
        .eq("status", "approved")
        .maybeSingle();
      return !!data;
    },

    async createRequest(memberId, quarter) {
      const { error } = await db.from("dues_payments").insert({ member_id: memberId, quarter });
      return !error;
    },

    async setStatus(id, status, note) {
      const { error } = await db.from("dues_payments").update({ status, note }).eq("id", id);
      return !error;
    },

    async cancelPending(memberId, quarter) {
      const { error } = await db
        .from("dues_payments")
        .delete()
        .eq("member_id", memberId)
        .eq("quarter", quarter)
        .eq("status", "pending");
      return !error;
    },

    async listPending() {
      const { data } = await db
        .from("dues_payments")
        .select(`id, quarter, requested_at, ${REQUESTER}`)
        .eq("status", "pending")
        .order("requested_at");
      return (data ?? []).map((d) => ({ id: d.id, quarter: d.quarter, requestedAt: d.requested_at, ...toRequester(d.profiles) }));
    },

    async listReviewed(quarters, limit) {
      const { data } = await db
        .from("dues_payments")
        .select(`id, quarter, status, note, reviewed_at, ${REQUESTER}`)
        .neq("status", "pending")
        .in("quarter", quarters)
        .order("reviewed_at", { ascending: false })
        .limit(limit);
      return (data ?? []).map((d) => ({
        id: d.id,
        quarter: d.quarter,
        status: d.status as ReviewedDues["status"],
        note: d.note,
        reviewedAt: d.reviewed_at,
        ...toRequester(d.profiles),
      }));
    },
  };
}
