/** 불러오는 동안 실제 화면과 같은 자리를 잡아 두는 회색 틀 */

/** 회색 막대 하나. 크기는 className으로 준다 */
export function Bone({ className }: { className: string }) {
  return <div className={`rounded-md bg-line-soft ${className}`} />;
}

/** 화면 전체 틀. 스크린리더에는 "불러오는 중"만 읽어 준다 */
export function SkeletonScreen({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <div role="status">
      <span className="sr-only">불러오는 중</span>
      <div aria-hidden="true" className={`animate-pulse ${className}`}>
        {children}
      </div>
    </div>
  );
}

/** 날짜 칸 + 두 줄짜리 목록 */
export function SkeletonList({ rows = 4 }: { rows?: number }) {
  return (
    <div className="rounded-card border border-line bg-card px-4">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 border-b border-line-soft py-3 last:border-0">
          <Bone className="h-12 w-11 shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Bone className="h-4 w-1/2" />
            <Bone className="h-3 w-3/4" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** 제목 한 줄과 내용 몇 줄이 있는 카드 */
export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div className="flex flex-col gap-3 rounded-card border border-line bg-card p-4">
      <Bone className="h-5 w-2/5" />
      {Array.from({ length: lines }, (_, i) => (
        <Bone key={i} className="h-4 w-full" />
      ))}
    </div>
  );
}
