"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export interface SelectOption {
  value: string;
  label: string;
}

interface SearchableSelectProps {
  label: string;
  required?: boolean;
  placeholder?: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
}

export function SearchableSelect({
  label,
  required = false,
  placeholder = "Search...",
  options,
  value,
  onChange,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 0,
  });
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        buttonRef.current &&
        !buttonRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const handleScrollOrResize = () => {
      if (open && buttonRef.current) {
        const rect = buttonRef.current.getBoundingClientRect();
        setCoords({ top: rect.bottom + 6, left: rect.left, width: rect.width });
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [open]);

  const toggleOpen = () => {
    if (!open && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setCoords({ top: rect.bottom + 6, left: rect.left, width: rect.width });
    }
    setOpen((v) => !v);
  };

  const selected = options.find((o) => o.value === value);
  const filtered = options.filter((o) =>
    o.label.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="relative">
      <label className="mb-1.5 block text-xs font-medium text-slate-200">
        {label} {required && <span className="text-rose-400">*</span>}
      </label>

      <button
        ref={buttonRef}
        type="button"
        onClick={toggleOpen}
        className="ece-glass-input flex w-full items-center justify-between rounded-xl border border-white/20 px-3.5 py-2.5 text-left text-sm text-white outline-none transition hover:border-cyan-300/45 focus:border-teal-300/80"
      >
        <span className={selected ? "truncate text-white" : "truncate text-cyan-100/45"}>
          {selected ? selected.label : placeholder}
        </span>
        <span className="ml-2 text-[10px] text-cyan-200/80">{open ? "▴" : "▾"}</span>
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            style={{ top: coords.top, left: coords.left, width: coords.width }}
            className="fixed z-[9999] rounded-2xl border border-cyan-300/40 bg-[#062b42]/95 p-2 shadow-[0_24px_60px_rgba(2,12,24,0.9)] backdrop-blur-2xl"
          >
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={placeholder}
              className="ece-glass-input mb-1.5 w-full rounded-xl border border-white/20 px-3 py-1.5 text-xs text-white placeholder:text-cyan-100/45 outline-none focus:border-teal-300/80"
            />
            <div className="max-h-48 space-y-0.5 overflow-y-auto">
              {!required && (
                <button
                  type="button"
                  onClick={() => {
                    onChange("");
                    setOpen(false);
                    setQuery("");
                  }}
                  className="w-full rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-300 hover:bg-white/10"
                >
                  None
                </button>
              )}
              {filtered.length === 0 ? (
                <p className="px-2.5 py-2 text-xs text-slate-400">No matches found</p>
              ) : (
                filtered.map((opt) => {
                  const isSelected = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                        setQuery("");
                      }}
                      className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                        isSelected
                          ? "bg-gradient-to-r from-emerald-400/25 to-cyan-400/25 font-semibold text-white"
                          : "text-slate-200 hover:bg-white/10"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
