import { Bone, SkeletonCard, SkeletonList, SkeletonScreen } from "@/components/Skeleton";

export default function Loading() {
  return (
    <SkeletonScreen className="flex flex-col gap-4 px-5 pt-6">
      <SkeletonCard lines={3} />
      <Bone className="h-4 w-20" />
      <SkeletonList rows={3} />
    </SkeletonScreen>
  );
}
