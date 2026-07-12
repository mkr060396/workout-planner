"use client";

// ---------------------------------------------------------------------------
// A custom dropdown to replace the native <select>.
//
// Why build our own? Browsers render the native <select> popup themselves, so
// its background/highlight can't be styled with CSS — it never matched our dark
// theme. This component is plain markup we fully control: dark styling + a pink
// highlight, plus keyboard support and click-outside-to-close.
//
// It supports:
//  - a normal value (the selected option's label shows in the trigger), and
//  - a "one-shot picker" mode: pass value="" + a placeholder, and it acts as an
//    action menu (used for "Add exercise" / "Move session"), staying on the
//    placeholder after each pick.
//  - optional grouping: give options a `group` and a header shows per group.
// ---------------------------------------------------------------------------

import { useEffect, useRef, useState } from "react";

export interface SelectOption {
  value: string;
  label: string;
  /** Optional group name — a header renders when it changes between items. */
  group?: string;
}

interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  /** Shown in the trigger when `value` matches no option (one-shot picker). */
  placeholder?: string;
  ariaLabel: string;
  /** Layout classes for the wrapper (e.g. "flex-1 min-w-0"). */
  className?: string;
  /** Border/colour classes for the trigger button (overrides the default). */
  triggerClassName?: string;
}

export function Select({
  value,
  onChange,
  options,
  placeholder,
  ariaLabel,
  className,
  triggerClassName,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  // Which option is highlighted (keyboard/hover). Index into `options`.
  const [activeIndex, setActiveIndex] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selected = options.find((o) => o.value === value);
  const triggerLabel = selected ? selected.label : (placeholder ?? "Select…");

  // Close when clicking anywhere outside the component.
  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  // Keep the highlighted option scrolled into view while navigating.
  useEffect(() => {
    if (!open || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(
      `[data-index="${activeIndex}"]`,
    );
    el?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open]);

  function openMenu() {
    // Highlight the current selection (or the first item) when opening.
    const idx = options.findIndex((o) => o.value === value);
    setActiveIndex(idx >= 0 ? idx : 0);
    setOpen(true);
  }

  function choose(index: number) {
    const opt = options[index];
    if (!opt) return;
    onChange(opt.value);
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    // Closed: Enter/Space/ArrowDown open the menu. preventDefault stops the
    // button's own click from also firing (which would immediately re-toggle).
    if (!open) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    // Open: navigate / select / close.
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActiveIndex((i) => Math.min(options.length - 1, i + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
        break;
      case "Home":
        e.preventDefault();
        setActiveIndex(0);
        break;
      case "End":
        e.preventDefault();
        setActiveIndex(options.length - 1);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        choose(activeIndex);
        break;
      case "Escape":
        e.preventDefault();
        setOpen(false);
        break;
    }
  }

  return (
    <div ref={wrapRef} className={"relative " + (className ?? "")}>
      <button
        type="button"
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        className={
          "flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-sm transition " +
          (triggerClassName ??
            "border-neutral-300 hover:border-neutral-400 dark:border-neutral-700 dark:hover:border-neutral-600")
        }
      >
        <span className="truncate">{triggerLabel}</span>
        <span className="shrink-0 text-xs opacity-60">▾</span>
      </button>

      {open && (
        <ul
          ref={listRef}
          role="listbox"
          aria-label={ariaLabel}
          className="absolute z-50 mt-1 max-h-64 w-full min-w-max overflow-y-auto rounded-lg border border-neutral-200 bg-white py-1 shadow-lg dark:border-neutral-700 dark:bg-neutral-800"
        >
          {options.map((opt, idx) => {
            const showGroupHeader =
              opt.group && opt.group !== options[idx - 1]?.group;
            const isActive = idx === activeIndex;
            const isSelected = opt.value === value;
            return (
              <li key={opt.value + idx}>
                {showGroupHeader && (
                  <div className="px-2.5 pb-0.5 pt-1.5 text-[10px] font-semibold uppercase tracking-wide text-neutral-400">
                    {opt.group}
                  </div>
                )}
                <div
                  role="option"
                  aria-selected={isSelected}
                  data-index={idx}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => choose(idx)}
                  className={
                    "cursor-pointer px-2.5 py-1.5 text-sm " +
                    (isActive
                      ? "bg-pink-600 text-white" // keyboard/hover highlight
                      : isSelected
                        ? "bg-pink-50 text-pink-700 dark:bg-pink-950/50 dark:text-pink-300"
                        : "text-neutral-800 dark:text-neutral-200")
                  }
                >
                  {opt.label}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
