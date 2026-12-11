import { requireMember } from "@/lib/member";
import { BottomTabs } from "./BottomTabs";

// 회원 앱: 모바일 전용, 하단 탭 3개 (훈련 · 내 기록 · 내 정보)
export default async function MemberLayout({ children }: LayoutProps<"/">) {
  await requireMember();

  return (
    <div className="mx-auto flex w-full max-w-[480px] flex-1 flex-col">
      <div className="flex flex-1 flex-col pb-28">{children}</div>
      <BottomTabs />
    </div>
  );
}
