"use client";
import { X } from "@phosphor-icons/react";
import { useEffect, useRef } from "react";
export default function Sheet({ title, onClose, children, className = "" }: { title: string; onClose: () => void; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; d?.showModal(); return () => d?.close(); }, []);
  return <dialog ref={ref} className={`sheet ${className}`} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }}><button className="x" onClick={onClose} aria-label="Close"><X size={20} weight="bold" /></button>{children}</dialog>;
}
