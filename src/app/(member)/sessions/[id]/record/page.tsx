import Link from "next/link";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/member";
import { formatSessionTime } from "@/lib/format";
import { PageTitle } from "../../../PageTitle";
import { RecordForm, type ExistingFile } from "./RecordForm";
import { RecordView } from "./RecordView";
import { makeRecordRepository } from "@/features/records/data/supabaseRecordRepository";
import { getRecordScreen } from "@/features/records/domain/usecases/getRecordScreen";

export default async function RecordPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ back?: string }> }) {
  const member = await requireMember();
  const { id: sessionId } = await params;
  const { back } = await searchParams;
  // 돌아갈 곳은 훈련 탭(기본) 또는 내 기록 탭의 그 달만 허용
  const fromRecords = typeof back === "string" && /^\/records(\?m=\d{4}-\d{2})?$/.test(back);
  const returnTo = fromRecords ? back! : "/sessions";
  const { userId } = member;

  const screen = await getRecordScreen(makeRecordRepository(member.supabase), { sessionId, userId, isActive: member.isActive });
  if (!screen) redirect(returnTo);
  const { session, recordId } = screen;
  // 주소를 못 만든 사진도 순번이 차 있으므로 빼지 않고 넘긴다
  const existing: ExistingFile[] = screen.files.map((f) => ({ idx: f.idx, url: f.url ?? "" }));

  return (
    <>
      <PageTitle>{recordId ? "내 기록" : "기록 올리기"}</PageTitle>
      <main className="flex flex-col gap-4 px-5 pb-24 pt-3">
        <Link href={returnTo} className="-ml-1 flex h-11 items-center gap-0.5 self-start pr-3 text-body text-brand">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" />
          </svg>
          {fromRecords ? "내 기록" : "훈련"}
        </Link>
        <div>
          <p className="text-title font-strong" aria-hidden>
            {recordId ? "내 기록" : "기록 올리기"}
          </p>
          <p className="text-caption text-muted">
            {formatSessionTime(session.startsAt)} · {session.title}
          </p>
        </div>
        {member.isActive ? (
          <RecordForm sessionId={sessionId} userId={userId} recordId={recordId} existing={existing} returnTo={returnTo} />
        ) : (
          <RecordView photos={existing.filter((f) => f.url).map((f) => ({ src: f.url, label: `사진 ${f.idx}` }))} />
        )}
      </main>
    </>
  );
}
