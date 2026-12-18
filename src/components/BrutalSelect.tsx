'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface BrutalSelectOption {
  value: string;
  label: string;
  badge?: string;
}

interface BrutalSelectProps {
  value: string;
  options: BrutalSelectOption[];
  onChange: (value: string) => void;
  prefix?: string;
  disabled?: boolean;
  ariaLabel?: string;
  buttonClassName?: string;
  menuClassName?: string;
}

export function BrutalSelect({
  value,
  options,
  onChange,
  prefix,
  disabled = false,
  ariaLabel,
  buttonClassName = 'h-10 px-3 text-xs',
  menuClassName = 'w-44',
}: BrutalSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const current = options.find((o) => o.value === value) || options[0];

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center justify-between gap-2 rounded-lg border-2 border-zinc-900 bg-[#FFFDF7] font-mono font-bold text-zinc-950 shadow-[3px_3px_0px_0px_#18181B] transition-all hover:-translate-x-[1px] hover:-translate-y-[1px] hover:bg-amber-100 hover:shadow-[4px_4px_0px_0px_#18181B] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:pointer-events-none disabled:opacity-50 ${buttonClassName}`}
      >
        <span className="flex items-center gap-1.5 truncate">
          {prefix && <span className="text-amber-600">{prefix}</span>}
          <span className="truncate">{current?.label ?? value}</span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          className={`absolute left-0 top-full z-40 mt-2 max-h-60 overflow-y-auto rounded-xl border-2 border-zinc-900 bg-[#FFFDF7] p-1.5 shadow-[5px_5px_0px_0px_#18181B] sm:left-auto sm:right-0 ${menuClassName}`}
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left font-mono text-xs font-bold transition ${
                  active
                    ? 'border-2 border-zinc-900 bg-amber-300 text-zinc-950'
                    : 'border-2 border-transparent text-zinc-800 hover:bg-amber-100'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {opt.badge && (
                  <span className="shrink-0 rounded border border-zinc-900 bg-amber-100 px-1 text-[10px] text-zinc-950">
                    {opt.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
