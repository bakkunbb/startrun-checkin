import { requireMember } from "@/lib/member";
import { MemberHeader } from "../MemberHeader";

// 다음 단위에서 구현: 월별 출석·분류별 횟수, 출석한 훈련과 기록
export default async function RecordsPage() {
  const member = await requireMember();
  return (
    <>
      <MemberHeader title="내 기록" member={member} />
      <p className="mx-6 rounded-[18px] border-[1.5px] border-dashed border-line p-6 text-center text-[16px] text-muted">
        준비 중이에요.
      </p>
    </>
  );
}
