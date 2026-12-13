import { Bone, SkeletonList, SkeletonScreen } from "@/components/Skeleton";

// 운영진 화면은 모두 "제목줄 + 목록" 구조라 하나를 같이 쓴다
export default function Loading() {
  return (
    <SkeletonScreen className="">
      <div className="flex min-h-21 items-center px-6 pb-4 pt-6 lg:px-10 lg:pt-10">
        <Bone className="h-7 w-32" />
      </div>
      <div className="flex max-w-3xl flex-col gap-3 px-5 lg:px-10">
        <SkeletonList rows={5} />
      </div>
    </SkeletonScreen>
  );
}
