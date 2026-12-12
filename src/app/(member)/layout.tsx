import { redirect } from "next/navigation";
import { requireMember } from "@/lib/member";
import { BottomTabs } from "./BottomTabs";

// 회원 앱: 모바일 전용, 하단 탭 3개 (훈련 · 내 기록 · 내 정보)
export default async function MemberLayout({ children }: LayoutProps<"/">) {
  // 운영진 계정은 회원 기능을 쓰지 않는다 (훈련 참여는 개인 회원 계정으로)
  const member = await requireMember();
  if (member.isStaff) redirect("/admin/sessions");

  return (
    <div className="mx-auto flex w-full max-w-[480px] flex-1 flex-col">
      <div className="flex flex-1 flex-col pb-[calc(5rem+env(safe-area-inset-bottom))]">{children}</div>
      <BottomTabs />
    </div>
  );
}
