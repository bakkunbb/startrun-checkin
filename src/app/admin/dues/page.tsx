import { requireStaff } from "@/lib/member";
import { currentQuarter, nextQuarter, quarterLabel } from "@/lib/quarter";
import { AdminHeader } from "../AdminHeader";
import { PendingActions, UndoReview } from "./DuesActions";

const fmt = (iso: string) =>
  new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

export default async function DuesPage() {
  const { supabase } = await requireStaff();
  const cur = currentQuarter();
  const next = nextQuarter(cur);

  const [{ data: waiting }, { data: done }] = await Promise.all([
    supabase
      .from("dues_payments")
      .select("id, quarter, requested_at, profiles!dues_payments_member_id_fkey(name, groups(name))")
      .eq("status", "pending")
      .order("requested_at"),
    supabase
      .from("dues_payments")
      .select("id, quarter, status, note, reviewed_at, profiles!dues_payments_member_id_fkey(name, groups(name))")
      .neq("status", "pending")
      .in("quarter", [cur, next])
      .order("reviewed_at", { ascending: false })
      .limit(50),
  ]);

  return (
    <>
      <AdminHeader title="회비 승인" />
      <main className="flex flex-col gap-4 px-6 lg:px-10">
        <p className="text-caption text-muted">입금 내역을 확인하고 승인해 주세요. 승인하면 그 분기에 바로 정회원이 돼요.</p>

        <h2 className="text-title font-strong">승인 대기 {waiting?.length ?? 0}건</h2>
        {!waiting?.length && (
          <p className="rounded-card border border-dashed border-line p-6 text-center text-body text-muted">대기 중인 요청이 없어요.</p>
        )}
        <ul className="flex flex-col gap-3">
          {waiting?.map((d) => (
            <li key={d.id} className="flex flex-col gap-3 rounded-card border border-line bg-card p-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-title font-strong">
                  {d.profiles?.name}
                  <span className="ml-2 text-caption font-strong text-brand">{d.profiles?.groups?.name ?? "그룹 미정"}</span>
                </p>
                <p className="mt-0.5 text-body text-sub">{quarterLabel(d.quarter)}</p>
                <p className="text-caption text-muted">{fmt(d.requested_at)} 요청</p>
              </div>
              <PendingActions id={d.id} name={d.profiles?.name ?? ""} />
            </li>
          ))}
        </ul>

        <h2 className="mt-4 text-body font-strong text-muted">처리한 요청 ({quarterLabel(cur).split(" (")[0]} · 다음 분기)</h2>
        {!done?.length && <p className="text-body text-muted">아직 없어요.</p>}
        <ul className="flex flex-col overflow-hidden rounded-card border border-line bg-card empty:hidden">
          {done?.map((d) => (
            <li key={d.id} className="flex items-center gap-3 border-b border-line-soft px-4 py-3 last:border-0 lg:px-5">
              <div className="min-w-0 flex-1">
                <p className="text-body font-strong">
                  {d.profiles?.name} <span className="whitespace-nowrap font-normal text-muted">· {quarterLabel(d.quarter).split(" (")[0]}</span>
                </p>
                {d.status === "rejected" && d.note && <p className="text-caption text-muted">사유: {d.note}</p>}
                {d.reviewed_at && <p className="text-caption text-muted">{fmt(d.reviewed_at)} 처리</p>}
              </div>
              <span
                className={`shrink-0 rounded-full px-3 py-1 text-caption font-strong ${
                  d.status === "approved" ? "bg-brand-soft text-brand" : "bg-danger-bg text-danger-ink"
                }`}
              >
                {d.status === "approved" ? "승인" : "반려"}
              </span>
              <UndoReview id={d.id} />
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
