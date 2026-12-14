// 훈련 일정 등록·수정의 입력 규칙
import { kstToIso } from "@/lib/format";

export type SessionInput = {
  title: string;
  categoryId: string;
  details: string;
  location: string;
  /** "2026-12-11" (한국 날짜) */
  date: string;
  /** "19:30" (한국 시간) */
  time: string;
  /** 그룹 id → 값 */
  groupValues: Record<string, string>;
  useGroupValues: boolean;
  cancelled: boolean;
};

export type SessionFields = { title: string; location: string; startsAt: string; categoryId: string };

export function validateSession(input: SessionInput): { fields: SessionFields; error?: undefined } | { error: string; fields?: undefined } {
  const { title, categoryId, date, time, location } = input;
  if (!title) return { error: "기본 타이틀을 입력해 주세요." };
  if (!categoryId) return { error: "훈련 분류를 골라주세요." };
  if (!date || !time) return { error: "날짜와 시간을 입력해 주세요." };
  if (!location) return { error: "장소를 입력해 주세요." };
  const startsAt = kstToIso(date, time);
  if (Number.isNaN(Date.parse(startsAt))) return { error: "날짜와 시간을 다시 확인해 주세요." };
  return { fields: { title, location, startsAt, categoryId } };
}

/** 실제로 저장할 그룹별 값: 토글이 꺼져 있으면 없음, 빈 칸은 뺀다 */
export function groupValuesToSave(input: SessionInput) {
  if (!input.useGroupValues) return [];
  return Object.entries(input.groupValues)
    .map(([groupId, value]) => ({ groupId, value: value.trim() }))
    .filter((v) => v.value);
}

/** 취소 토글: 켜져 있으면 처음 취소한 시각을 유지, 꺼지면 복구(null) */
export const nextCancelledAt = (current: string | null, cancelled: boolean, nowIso: string) =>
  cancelled ? (current ?? nowIso) : null;

/** 분류 선택지: 보관된 분류는 숨기되, 이 훈련에 이미 쓰인 분류는 남긴다 */
export const selectableCategories = (
  categories: { id: string; name: string; archived: boolean }[],
  keepId?: string,
) => categories.filter((c) => !c.archived || c.id === keepId).map(({ id, name }) => ({ id, name }));
