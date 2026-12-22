"use client";

import { useLayoutEffect, useRef } from "react";

/** One choice from a few. The ink pill belongs to the pressed button and slides in from the previous one. */
export function Segmented<Id extends string>({ label, options, value, onChange, disabled }: {
  label: string;
  options: readonly { id: Id; label: string }[];
  value: Id;
  onChange: (id: Id) => void;
  disabled?: boolean;
}) {
  const group = useRef<HTMLDivElement>(null);
  const previous = useRef<{ left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const button = group.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!button) return;
    const from = previous.current;
    const to = { left: button.offsetLeft, width: button.offsetWidth };
    previous.current = to;
    if (!from || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    button.querySelector("i")!.animate(
      [{ transform: `translateX(${from.left - to.left}px)`, width: `${from.width}px` }, { transform: "none", width: `${to.width}px` }],
      { duration: 320, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
    );
  }, [value]);

  return (
    <div ref={group} className="segmented" role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option.id} type="button" aria-pressed={option.id === value} disabled={disabled} onClick={() => onChange(option.id)}>
          <i aria-hidden="true" />
          <span>{option.label}</span>
        </button>
      ))}
    </div>
  );
}
