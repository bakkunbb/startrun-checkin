// 공통 UI 조각. 토큰은 globals.css 참고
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
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-caption text-sub">
        {label}
        {hint && <span className="text-muted"> · {hint}</span>}
      </label>
      {children}
    </div>
  );
}

export function TextInput(props: ComponentProps<"input">) {
  return (
    <input
      autoComplete="off"
      {...props}
      className={`h-12 w-full rounded-card border border-line bg-card px-4 text-body text-ink placeholder:text-muted focus:border-brand ${props.className ?? ""}`}
    />
  );
}

export function Notice({ tone, children }: { tone: "error" | "success" | "warn"; children: ReactNode }) {
  const styles = {
    error: "bg-danger-bg text-danger-ink",
    success: "bg-brand-soft text-brand",
    warn: "bg-warn-bg text-warn-ink border border-warn-line",
  }[tone];
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-card px-4 py-3 text-body leading-snug ${styles}`}>
      {children}
    </p>
  );
}
