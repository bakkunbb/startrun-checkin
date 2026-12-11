"use client";

/** 기록 입력: 시간·분·초를 숫자 칸으로 (휴대폰에서 콜론을 칠 필요 없게) */
export function TimeBox({ name, unit, label, defaultValue, onChange }: {
  name: string;
  unit: string;
  label: string;
  defaultValue?: string;
  onChange?: (v: string) => void;
}) {
  return (
    <span className="flex items-center gap-1.5">
      <input
        name={name}
        aria-label={label}
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={2}
        defaultValue={defaultValue}
        onChange={(e) => onChange?.(e.target.value)}
        className="h-14 w-16 rounded-2xl border-[1.5px] border-line bg-card text-center text-[17px] outline-none focus:border-brand"
      />
      <span className="text-[15px] text-muted">{unit}</span>
    </span>
  );
}

/** "10km" 같은 제목 + 시간·분·초 세 칸. 칸 이름은 `${prefix}_h|m|s` */
export function RecordInput({ prefix, title, values, onChange }: {
  prefix: string;
  title: string;
  values?: { h?: string; m?: string; s?: string };
  onChange?: (part: "h" | "m" | "s", v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[15px] font-bold text-sub">{title}</span>
      <div className="flex items-center gap-3">
        <TimeBox name={`${prefix}_h`} unit="시간" label={`${title} 시간`} defaultValue={values?.h} onChange={(v) => onChange?.("h", v)} />
        <TimeBox name={`${prefix}_m`} unit="분" label={`${title} 분`} defaultValue={values?.m} onChange={(v) => onChange?.("m", v)} />
        <TimeBox name={`${prefix}_s`} unit="초" label={`${title} 초`} defaultValue={values?.s} onChange={(v) => onChange?.("s", v)} />
      </div>
    </div>
  );
}
