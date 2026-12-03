import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useBottomSheetContext } from '../../context/BottomSheetContext';

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxHeight?: string;
  className?: string;
}

/** Same as .sheet-out in index.css */
const OUT_MS = 260;
const OUT_EASE = 'cubic-bezier(0.4, 0, 0.8, 0.4)';

/**
 * The drawer was removed while on screen (its screen changed or its data was cleared), so React can't animate it:
 * a copy slides out in its place.
 */
const slideOutCopy = (root: HTMLElement) => {
  const panel = root.querySelector<HTMLElement>('[data-sheet-panel]');
  const parent = root.parentElement;
  if (!panel || !parent) return;

  const offset = new DOMMatrixReadOnly(getComputedStyle(panel).transform).m42;
  const backdrop = root.querySelector<HTMLElement>('[data-sheet-backdrop]');
  const opacity = backdrop ? getComputedStyle(backdrop).opacity : '1';
  const copy = root.cloneNode(true) as HTMLElement;
  // cloneNode doesn't carry scroll positions or typed values
  const from = root.querySelectorAll<HTMLElement>('*');
  const scrolls = [...from].map((el) => el.scrollTop);
  const values = [...from].map((el) => (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el.value : null));

  // After React has finished: if the drawer is still there (StrictMode's test unmount), there's nothing to do
  queueMicrotask(() => {
    if (root.isConnected || !parent.isConnected) return;
    copy.style.pointerEvents = 'none';
    copy.setAttribute('aria-hidden', 'true');
    copy.removeAttribute('role');
    parent.appendChild(copy);
    copy.querySelectorAll<HTMLElement>('*').forEach((el, i) => {
      if (scrolls[i]) el.scrollTop = scrolls[i];
      if (values[i] !== null && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) el.value = values[i]!;
    });
    const timing: KeyframeAnimationOptions = { duration: OUT_MS, easing: OUT_EASE, fill: 'forwards' };
    const copyPanel = copy.querySelector<HTMLElement>('[data-sheet-panel]')!;
    const copyBackdrop = copy.querySelector<HTMLElement>('[data-sheet-backdrop]');
    copyPanel.style.animation = 'none';
    if (copyBackdrop) copyBackdrop.style.animation = 'none';
    copyBackdrop?.animate([{ opacity }, { opacity: 0 }], timing);
    copyPanel.animate([{ transform: `translateY(${offset}px)` }, { transform: 'translateY(100%)' }], timing);
    setTimeout(() => copy.remove(), OUT_MS + 20);
  });
};

/** Bottom drawer: always slides in from the bottom and slides back out, however it's opened or closed */
export const BottomSheet: React.FC<BottomSheetProps> = ({
  isOpen,
  onClose,
  children,
  maxHeight = 'max-h-[92%]',
  className = '',
}) => {
  const sheetId = useId();
  const { registerSheet, unregisterSheet } = useBottomSheetContext();
  const rootRef = useRef<HTMLDivElement>(null);

  const [phase, setPhase] = useState<'closed' | 'open' | 'closing'>(isOpen ? 'open' : 'closed');
  if (isOpen && phase !== 'open') setPhase('open');
  if (!isOpen && phase === 'open') setPhase('closing');

  // While sliding out, keep showing what was there (parents often clear their data as they close)
  const shown = useRef({ children, maxHeight, className });
  if (isOpen) shown.current = { children, maxHeight, className };

  useEffect(() => {
    registerSheet(sheetId, phase === 'open', phase === 'open' ? onClose : undefined);
  }, [phase, sheetId, registerSheet, onClose]);

  useEffect(() => () => unregisterSheet(sheetId), [sheetId, unregisterSheet]);

  useEffect(() => {
    if (phase !== 'closing') return;
    const timer = setTimeout(() => setPhase('closed'), OUT_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  useLayoutEffect(
    () => () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps
      if (rootRef.current) slideOutCopy(rootRef.current);
    },
    []
  );

  // Drag down from the top (the handle and header) to close; a short drag springs back
  const drag = useRef<{ id: number; y: number; t: number; dy: number; v: number } | null>(null);
  const parts = () => {
    const root = rootRef.current;
    return { panel: root?.querySelector<HTMLElement>('[data-sheet-panel]'), backdrop: root?.querySelector<HTMLElement>('[data-sheet-backdrop]') };
  };
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const { panel } = parts();
    if (!panel || closing || e.button !== 0) return;
    const target = e.target as HTMLElement;
    const inHandle = target.closest('[data-sheet-handle]') || e.clientY - panel.getBoundingClientRect().top < 28;
    if (!inHandle || target.closest('button, input, textarea, select, a')) return;
    drag.current = { id: e.pointerId, y: e.clientY, t: e.timeStamp, dy: 0, v: 0 };
    panel.setPointerCapture(e.pointerId);
    panel.style.transition = 'none';
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const { panel, backdrop } = parts();
    if (!d || d.id !== e.pointerId || !panel) return;
    const dy = Math.max(0, e.clientY - d.y);
    d.v = (dy - d.dy) / Math.max(1, e.timeStamp - d.t);
    d.dy = dy;
    d.t = e.timeStamp;
    panel.style.animation = 'none';
    panel.style.transform = `translateY(${dy}px)`;
    if (backdrop) {
      backdrop.style.animation = 'none';
      backdrop.style.opacity = String(Math.max(0, 1 - dy / panel.offsetHeight));
    }
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const { panel, backdrop } = parts();
    if (!d || d.id !== e.pointerId || !panel) return;
    drag.current = null;
    if (!d.dy) return;
    const close = d.dy > panel.offsetHeight * 0.25 || d.v > 0.5;
    const timing: KeyframeAnimationOptions = { duration: close ? 200 : 220, easing: close ? OUT_EASE : 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'forwards' };
    // Carries on from where the finger left it
    const slide = panel.animate([{ transform: `translateY(${d.dy}px)` }, { transform: close ? 'translateY(100%)' : 'translateY(0)' }], timing);
    const fade = backdrop?.animate([{ opacity: backdrop.style.opacity || '1' }, { opacity: close ? 0 : 1 }], timing);
    if (close) {
      onClose();
      return;
    }
    // Sprung back: let go of the animation, so the next drag can move it again
    slide.onfinish = () => {
      panel.style.transform = '';
      slide.cancel();
      if (backdrop) backdrop.style.opacity = '';
      fade?.cancel();
    };
  };

  if (phase === 'closed') return null;

  const closing = phase === 'closing';
  const view = shown.current;

  const sheetElement = (
    <div
      ref={rootRef}
      className={`absolute inset-0 z-40 flex flex-col justify-end select-none overflow-hidden ${closing ? 'pointer-events-none' : 'pointer-events-auto'}`}
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop covering the entire phone screen: top notch, header, tabs, and content */}
      <div
        data-sheet-backdrop
        className={`absolute inset-0 bg-slate-900/60 backdrop-blur-xs cursor-pointer ${closing ? 'sheet-backdrop-out' : 'sheet-backdrop-in'}`}
        onClick={onClose}
      />

      {/* Sheet Container contained strictly within mobile screen */}
      <div
        data-sheet-panel
        className={`relative z-10 w-full bg-white rounded-t-[28px] shadow-2xl flex flex-col ${view.maxHeight} translate-y-0 ${
          closing ? 'sheet-out' : 'sheet-in'
        } ${view.className}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {view.children}
      </div>
    </div>
  );

  const target = typeof document !== 'undefined' ? document.getElementById('mobile-sheet-portal') : null;
  return target ? createPortal(sheetElement, target) : sheetElement;
};
