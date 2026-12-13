import { Bone, SkeletonScreen } from "@/components/Skeleton";

export default function Loading() {
  return (
    <SkeletonScreen className="flex flex-col gap-4 px-5 pt-3">
      <Bone className="h-11 w-20" />
      <Bone className="h-10 w-2/3" />
      <div className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => (
          <Bone key={i} className="aspect-square" />
        ))}
      </div>
    </SkeletonScreen>
  );
}
