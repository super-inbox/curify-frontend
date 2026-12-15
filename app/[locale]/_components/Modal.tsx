"use client";

import { useAtom } from "jotai";
import { modalAtom } from "@/app/atoms/atoms";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

// Shared shell for existing task settings and the material-first entry.
export const MODAL_PANEL_CLASSES = "bg-white rounded-2xl flex flex-col w-[30rem] max-w-[calc(100vw-2rem)] min-w-0 max-h-[calc(100dvh-2rem)] px-6 sm:px-9 py-6";
export function ModalHeader({title,onClose,closeLabel="Close"}:{title:string;onClose:()=>void;closeLabel?:string}) {
  return <div className="flex items-start justify-between shrink-0">
    <h3 className="text-base text-[var(--c2)] mb-4">{title}</h3>
    <button type="button" aria-label={closeLabel} onClick={onClose} className="p-2.5 mt-[-0.25rem] mr-[-0.625rem] cursor-pointer rounded-full text-[var(--c2)] transition-colors hover:bg-[rgba(var(--c1-rgb),0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--p-blue)]"><X aria-hidden="true" size={18} /></button>
  </div>;
}

interface Props {
  title: string;
  open: boolean;
  children: React.ReactNode;
  onClose?: () => void;
  wide?: boolean;
}

export default function Modal(Props: Props) {
  const { title, open, children, onClose, wide = false } = Props;
  const close = () => onClose ? onClose() : setState(null);

  const [, setState] = useAtom(modalAtom);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const shadow = useMemo(() => {
    if (open) return "shadow-[0_0_1.25rem_rgba(var(--p-purple-rgb),0.3)]";
    return "shadow-[0_0_1.25rem_rgba(var(--p-purple-rgb),0)]";
  }, [open]);

  const opacity = useMemo(() => {
    if (open) return "opacity-100";
    return "opacity-0";
  }, [open]);

  if (!mounted || !open) return null;

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title}
      className={`
        flex items-center justify-center
        fixed z-[100] inset-0 w-full h-dvh isolate
        ${open ? "pointer-events-auto" : "pointer-events-none"}
      `}
    >
      <div
        className={`
          ${wide ? MODAL_PANEL_CLASSES.replace("w-[30rem]", "w-[58rem]") : MODAL_PANEL_CLASSES} transition-all duration-100 ${opacity} ${shadow}
        `}
      >
        <ModalHeader title={title} onClose={close} />
        <div className="min-h-0 overflow-y-auto overscroll-contain">{children}</div>
      </div>
      <div
        className={`
          fixed z-[-1] top-0 left-0 w-full h-full 
          transition duration-500
          ${
            open ? "bg-[rgba(var(--c1-rgb),0.2)]" : "bg-[rgba(var(--c1-rgb),0)]"
          }
        `}
        onClick={close}
      />
    </div>, document.body
  );
}
