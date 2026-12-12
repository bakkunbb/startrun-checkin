import Link from "next/link";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/member";
import { formatSessionTime } from "@/lib/format";
import { PageTitle } from "../../../PageTitle";
import { RecordForm, type ExistingFile } from "./RecordForm";

const BUCKET = "activity-screenshots";

export default async function RecordPage({ params }: { params: Promise<{ id: string }> }) {
  const member = await requireMember();
  const { id: sessionId } = await params;
  // 기록은 출석한 정회원만. 아니면 훈련 화면으로
  if (!member.isActive) redirect("/sessions");
  const { supabase, userId } = member;

  const [{ data: session }, { data: attended }, { data: record }] = await Promise.all([
    supabase.from("training_sessions").select("starts_at, title, cancelled_at").eq("id", sessionId).maybeSingle(),
    supabase.from("attendances").select("session_id").eq("session_id", sessionId).eq("member_id", userId).maybeSingle(),
    supabase.from("activity_records").select("id").eq("session_id", sessionId).eq("member_id", userId).maybeSingle(),
  ]);
  if (!session || !attended || session.cancelled_at) redirect("/sessions");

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
        <Link href="/sessions" className="-ml-1 flex h-11 items-center gap-0.5 self-start pr-3 text-body text-brand">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" />
          </svg>
          훈련
        </Link>
        <div>
          <p className="text-title font-strong" aria-hidden>
            {record ? "내 기록" : "기록 올리기"}
          </p>
          <p className="text-caption text-muted">
            {formatSessionTime(session.starts_at)} · {session.title}
          </p>
        </div>
        <RecordForm sessionId={sessionId} userId={userId} recordId={record?.id ?? null} existing={existing} />
      </main>
    </>
  );
}
