// 공통 UI 조각. 큰 글씨·큰 버튼 (40~50대 기준)
import Image from "next/image";
import type { ComponentProps, ReactNode } from "react";

export function Logo({ size = 96 }: { size?: number }) {
  return (
    <Image
      src="/logo.png"
      alt="StartRun"
      width={size}
      height={Math.round((size * 462) / 600)}
      priority
    />
  );
}

export function Field({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="text-[15px] font-bold text-sub">
        {label}
        {hint && <span className="font-normal text-faint"> · {hint}</span>}
      </label>
      {children}
    </div>
  );
}

export function TextInput(props: ComponentProps<"input">) {
  return (
    <input
      {...props}
      className={`h-14 w-full rounded-2xl border-[1.5px] border-line bg-card px-4 text-[17px] text-ink outline-none placeholder:text-faint focus:border-brand ${props.className ?? ""}`}
    />
  );
}

export function Notice({ tone, children }: { tone: "error" | "success" | "warn"; children: ReactNode }) {
  const styles = {
    error: "bg-danger-bg text-danger-ink",
    success: "bg-brand-soft text-brand",
    warn: "bg-warn-bg text-warn-ink border-[1.5px] border-warn-line",
  }[tone];
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-2xl px-4 py-3 text-[15px] leading-snug ${styles}`}>
      {children}
    </p>
  );
}
