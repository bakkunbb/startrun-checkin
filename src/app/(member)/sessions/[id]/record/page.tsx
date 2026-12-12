import Link from "next/link";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/member";
import { formatSessionTime } from "@/lib/format";
import { PageTitle } from "../../../PageTitle";
import { RecordForm, type ExistingFile } from "./RecordForm";
import { RecordView } from "./RecordView";

const BUCKET = "activity-screenshots";

export default async function RecordPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ back?: string }> }) {
  const member = await requireMember();
  const { id: sessionId } = await params;
  const { back } = await searchParams;
  // 돌아갈 곳은 훈련 탭(기본) 또는 내 기록 탭의 그 달만 허용
  const fromRecords = typeof back === "string" && /^\/records(\?m=\d{4}-\d{2})?$/.test(back);
  const returnTo = fromRecords ? back! : "/sessions";
  const { supabase, userId } = member;

  const [{ data: session }, { data: attended }, { data: record }] = await Promise.all([
    supabase.from("training_sessions").select("starts_at, title, cancelled_at").eq("id", sessionId).maybeSingle(),
    supabase.from("attendances").select("session_id").eq("session_id", sessionId).eq("member_id", userId).maybeSingle(),
    supabase.from("activity_records").select("id").eq("session_id", sessionId).eq("member_id", userId).maybeSingle(),
  ]);
  if (!session || !attended || session.cancelled_at) redirect(returnTo);
  // 새로 올리거나 고치는 건 정회원만. 정회원이 아니면 올려 둔 기록이 있을 때만 보기
  if (!member.isActive && !record) redirect(returnTo);

  let existing: ExistingFile[] = [];
  if (record) {
    const { data: files } = await supabase.from("activity_record_files").select("idx, storage_path").eq("record_id", record.id).order("idx");
    const rows = files ?? [];
    const { data: signed } = rows.length
      ? await supabase.storage.from(BUCKET).createSignedUrls(rows.map((f) => f.storage_path), 3600)
      : { data: [] };
    existing = rows.map((f, i) => ({ idx: f.idx, url: signed?.[i]?.signedUrl ?? "" }));
  }

  return (
    <>
      <PageTitle>{record ? "내 기록" : "기록 올리기"}</PageTitle>
      <main className="flex flex-col gap-4 px-5 pb-24 pt-3">
        <Link href={returnTo} className="-ml-1 flex h-11 items-center gap-0.5 self-start pr-3 text-body text-brand">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" />
          </svg>
          {fromRecords ? "내 기록" : "훈련"}
        </Link>
        <div>
          <p className="text-title font-strong" aria-hidden>
            {record ? "내 기록" : "기록 올리기"}
          </p>
          <p className="text-caption text-muted">
            {formatSessionTime(session.starts_at)} · {session.title}
          </p>
        </div>
        {member.isActive ? (
          <RecordForm sessionId={sessionId} userId={userId} recordId={record?.id ?? null} existing={existing} returnTo={returnTo} />
        ) : (
          <RecordView photos={existing.filter((f) => f.url).map((f) => ({ src: f.url, label: `사진 ${f.idx}` }))} />
        )}
      </main>
    </>
  );
}
