"use client";
import { useEffect, useId, useRef, useState } from "react";
import styles from "./CategorySelect.module.css";

export default function CategorySelect({ value, options, onChange }: { value: string; options: string[]; onChange: (option: string) => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const rect = trigger.current!.getBoundingClientRect();
    Object.assign(menu.current!.style, { top: `${rect.bottom + 6}px`, left: `${rect.left}px`, minWidth: `${rect.width}px` });
    menu.current!.showPopover();
    const items = menu.current!.querySelectorAll<HTMLButtonElement>('[role="option"]');
    items[Math.max(0, options.indexOf(value))]?.focus();
    const outside = (event: PointerEvent) => { if (!root.current!.contains(event.target as Node | null)) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open, options, value]);
  function choose(option: string) {
    onChange(option);
    setOpen(false);
    trigger.current!.focus();
  }
  return <div ref={root} className={styles.root} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <button ref={trigger} type="button" className={styles.trigger} aria-label={`大类：${value}`}
      aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? id : undefined}
      onClick={() => setOpen(current => !current)} onKeyDown={event => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); setOpen(true); }
      }}>{value}<span aria-hidden="true">⌄</span></button>
    {open && <div ref={menu} popover="manual" id={id} role="listbox" aria-label="大类" className={styles.menu} onKeyDown={event => {
      const items = [...menu.current!.querySelectorAll<HTMLButtonElement>('[role="option"]')];
      const index = items.indexOf(document.activeElement as HTMLButtonElement);
      if (event.key === "Escape") { event.preventDefault(); setOpen(false); trigger.current!.focus(); }
      const target = { ArrowDown: (index + 1) % items.length, ArrowUp: (index - 1 + items.length) % items.length, Home: 0, End: items.length - 1 }[event.key as "ArrowDown" | "ArrowUp" | "Home" | "End"];
      if (target !== undefined) { event.preventDefault(); items[target]?.focus(); }
    }}>
      {options.map(option => <button type="button" role="option" aria-selected={option === value} tabIndex={-1}
        className={styles.option} key={option} onPointerMove={event => {
          if (event.pointerType === "mouse" && event.currentTarget !== document.activeElement) event.currentTarget.focus({ preventScroll: true });
        }} onClick={() => choose(option)}>{option}</button>)}
    </div>}
  </div>;
}
