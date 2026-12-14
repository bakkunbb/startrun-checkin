export type Group = { id: string; name: string; max10kS: number | null };

export type Category = { id: string; name: string; archivedAt: string | null };

/** 저장할 값. order는 화면에 보이는 순서(1부터) */
export type GroupValues = { name: string; max10kS: number | null; order: number };
export type CategoryValues = { name: string; order: number };

/** 화면에서 받은 입력 한 줄. id가 없으면 새로 추가한 줄 */
export type GroupInput = { id?: string; name: string; min: string; sec: string };
export type CategoryInput = { id?: string; name: string };
