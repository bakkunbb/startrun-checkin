import { SkeletonCard, SkeletonScreen } from "@/components/Skeleton";

export default function Loading() {
  return (
    <SkeletonScreen className="flex flex-col gap-4 px-5 pt-6">
      <SkeletonCard lines={2} />
      <SkeletonCard lines={3} />
    </SkeletonScreen>
  );
}
