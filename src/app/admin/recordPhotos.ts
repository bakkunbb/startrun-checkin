"use server";

import { getMember } from "@/lib/member";
import { makeRecordRepository } from "@/features/records/data/supabaseRecordRepository";
import { listSignedFiles } from "@/features/records/domain/usecases/listSignedFiles";

export type RecordPhotosResult = { photos: { src: string; label: string }[] } | { error: string };

/** 멤버 기록의 스크린샷 주소(1시간짜리)를 돌려준다. 운영진 전용 */
export async function getRecordPhotos(recordId: string): Promise<RecordPhotosResult> {
  const member = await getMember();
  if (!member?.isStaff) return { error: "운영진만 볼 수 있어요." };
  if (!/^[0-9a-f-]{36}$/i.test(recordId)) return { error: "잘못된 요청이에요." };

  const files = await listSignedFiles(makeRecordRepository(member.supabase), recordId);
  if (!files.length) return { error: "올라온 사진이 없어요." };
  const photos = files.flatMap((f) => (f.url ? [{ src: f.url, label: `사진 ${f.idx}` }] : []));
  return photos.length ? { photos } : { error: "사진을 불러오지 못했어요." };
}
