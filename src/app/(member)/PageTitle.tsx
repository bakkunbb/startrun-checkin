// 화면 제목은 하단 탭이 알려 주므로 눈에는 보이지 않고, 스크린리더용으로만 둔다
export function PageTitle({ children }: { children: string }) {
  return <h1 className="sr-only">{children}</h1>;
}
