"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

/** Slider berbasis input range native (aksesibel, keyboard-friendly) dengan label & nilai. */
export function SliderField({
  id,
  label,
  value,
  onChange,
  min,
  max,
  step = 0.01,
  format = (v) => String(v),
  className,
  disabled,
}: {
  id: string;
  label: React.ReactNode;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  format?: (v: number) => string;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-semibold">
          {label}
        </label>
        <output htmlFor={id} className="text-xs tabular-nums text-muted-foreground">
          {format(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 w-full cursor-pointer accent-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50"
      />
    </div>
  );
}
