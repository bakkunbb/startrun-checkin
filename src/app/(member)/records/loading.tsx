import { Bone, SkeletonCard, SkeletonList, SkeletonScreen } from "@/components/Skeleton";

export default function Loading() {
  return (
    <SkeletonScreen className="flex flex-col gap-4 px-5 pt-6">
      <Bone className="h-11 w-full" />
      <SkeletonCard lines={2} />
      <SkeletonList rows={3} />
    </SkeletonScreen>
  );
}
