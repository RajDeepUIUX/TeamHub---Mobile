import React, { useEffect, useRef, useState } from 'react';
import { ArrowBigUp, Delete, Globe, Mic } from 'lucide-react';

/** Studio only: a phone keyboard that slides up when a text box in the emulated phone is focused */

type Field = HTMLInputElement | HTMLTextAreaElement;
type Layout = 'text' | 'email' | 'number' | 'decimal' | 'tel';

/** Height the screen gives up while it's open (the frame's canvas and sheets move up by this much) */
export const KEYBOARD_HEIGHT = 262;

const NOT_TYPED = new Set(['checkbox', 'radio', 'range', 'file', 'button', 'submit', 'reset', 'color', 'hidden', 'image']);

export const isTypable = (el: Element | null): el is Field =>
  (el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && !NOT_TYPED.has(el.type))) && !el.readOnly && !el.disabled;

const layoutOf = (el: Field): Layout => {
  const mode = el.getAttribute('inputmode');
  const type = el instanceof HTMLInputElement ? el.type : 'text';
  if (mode === 'tel' || type === 'tel') return 'tel';
  if (mode === 'numeric' || type === 'number') return 'number';
  if (mode === 'decimal') return 'decimal';
  if (mode === 'email' || type === 'email') return 'email';
  return 'text';
};

const returnLabel = (el: Field) => {
  const hint = el.getAttribute('enterkeyhint');
  if (hint === 'search' || (el instanceof HTMLInputElement && el.type === 'search')) return 'search';
  if (hint === 'next' || hint === 'go' || hint === 'send' || hint === 'done') return hint;
  return el instanceof HTMLTextAreaElement ? 'return' : 'done';
};

/** Types into a React-controlled field the way a real key press would */
const range = (el: Field) => {
  try {
    const s = el.selectionStart;
    const e = el.selectionEnd;
    if (s !== null && e !== null) return [s, e] as const;
  } catch {
    /* number / email inputs have no selection */
  }
  return [el.value.length, el.value.length] as const;
};
const setValue = (el: Field, value: string, caret: number) => {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  // After React has re-rendered (it may reformat the value)
  requestAnimationFrame(() => {
    try {
      const at = Math.min(caret + (el.value.length - value.length), el.value.length);
      el.setSelectionRange(at, at);
    } catch {
      /* no selection on this input type */
    }
  });
};
const type = (el: Field, text: string) => {
  const [s, e] = range(el);
  const next = el.value.slice(0, s) + text + el.value.slice(e);
  if (el.maxLength > 0 && next.length > el.maxLength) return;
  setValue(el, next, s + text.length);
};
const backspace = (el: Field) => {
  const [s, e] = range(el);
  if (s === e && s === 0) return;
  const from = s === e ? s - 1 : s;
  setValue(el, el.value.slice(0, from) + el.value.slice(e), from);
};
const press = (el: Field, key: string) => {
  const ev = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  return el.dispatchEvent(ev);
};

const LETTERS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const SYMBOLS = ['1234567890', '-/:;()$&@"', ".,?!'"];
const PAD: { k: string; sub?: string }[] = [
  { k: '1' }, { k: '2', sub: 'ABC' }, { k: '3', sub: 'DEF' },
  { k: '4', sub: 'GHI' }, { k: '5', sub: 'JKL' }, { k: '6', sub: 'MNO' },
  { k: '7', sub: 'PQRS' }, { k: '8', sub: 'TUV' }, { k: '9', sub: 'WXYZ' },
];

/** Keys never take focus from the field */
const Key: React.FC<{ onPress: () => void; className?: string; label?: string; children: React.ReactNode; repeat?: boolean }> = ({ onPress, className = '', label, children, repeat }) => {
  const timer = useRef<number>(0);
  const stop = () => window.clearTimeout(timer.current);
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={label}
      onPointerDown={(e) => {
        e.preventDefault();
        onPress();
        if (!repeat) return;
        // Held: repeats, like a real backspace
        const again = (delay: number) => (timer.current = window.setTimeout(() => (onPress(), again(70)), delay));
        again(420);
      }}
      onMouseDown={(e) => e.preventDefault()}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      className={`h-[42px] rounded-[6px] flex items-center justify-center select-none cursor-pointer shadow-[0_1px_0_rgba(0,0,0,0.3)] active:brightness-90 ${className}`}
    >
      {children}
    </button>
  );
};

export const VirtualKeyboard: React.FC<{ field: Field; onDone: () => void }> = ({ field, onDone }) => {
  const layout = layoutOf(field);
  const [shift, setShift] = useState<'off' | 'once' | 'lock'>('once');
  const [symbols, setSymbols] = useState(false);
  const lastShift = useRef(0);

  // A new field starts in letters, capitalised at the start
  useEffect(() => {
    setSymbols(false);
    setShift(field.value.length === 0 && layout === 'text' ? 'once' : 'off');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [field]);

  const typeChar = (c: string) => {
    type(field, shift !== 'off' ? c.toUpperCase() : c);
    if (shift === 'once') setShift('off');
  };
  const enter = () => {
    const go = press(field, 'Enter');
    if (go && field instanceof HTMLTextAreaElement && field.rows > 1) type(field, '\n');
    else if (go && returnLabel(field) !== 'next') onDone();
  };
  const tapShift = () => {
    const now = Date.now();
    // Double tap: caps lock
    if (now - lastShift.current < 300) setShift('lock');
    else setShift((s) => (s === 'off' ? 'once' : 'off'));
    lastShift.current = now;
  };

  const LIGHT = 'bg-white text-[#111] text-[22px] font-normal';
  const DARK = 'bg-[#ACB1BA] text-[#111] text-[15px]';
  const ret = returnLabel(field);
  const back = (
    <Key repeat onPress={() => backspace(field)} className={`${DARK} w-[42px]`} label="Delete">
      <Delete className="w-5 h-5" />
    </Key>
  );

  const pad = layout === 'number' || layout === 'decimal' || layout === 'tel';

  return (
    <div
      data-virtual-keyboard
      className="absolute inset-x-0 bottom-0 z-[60] bg-[#D1D4DA] px-[3px] pt-2 flex flex-col animate-in slide-in-from-bottom duration-200 ease-out select-none"
      style={{ height: KEYBOARD_HEIGHT }}
      onPointerDown={(e) => e.preventDefault()}
      onMouseDown={(e) => e.preventDefault()}
    >
      {pad ? (
        <div className="px-1 grid grid-cols-3 gap-[6px]">
          {PAD.map(({ k, sub }) => (
            <Key key={k} onPress={() => type(field, k)} className={`${LIGHT} h-[46px] flex-col !gap-0 leading-none`}>
              <span className="text-[24px] leading-6">{k}</span>
              {sub && <span className="text-[9px] font-bold tracking-[0.15em] text-[#333]">{sub}</span>}
            </Key>
          ))}
          {layout === 'tel' ? (
            <Key onPress={() => type(field, '+')} className={`${DARK} h-[46px] text-lg`}>
              + * #
            </Key>
          ) : layout === 'decimal' ? (
            <Key onPress={() => type(field, '.')} className={`${DARK} h-[46px] text-2xl`}>
              .
            </Key>
          ) : (
            <span />
          )}
          <Key onPress={() => type(field, '0')} className={`${LIGHT} h-[46px]`}>
            <span className="text-[24px]">0</span>
          </Key>
          <Key repeat onPress={() => backspace(field)} className={`${DARK} h-[46px]`} label="Delete">
            <Delete className="w-6 h-6" />
          </Key>
        </div>
      ) : (
        <div className="flex flex-col gap-[11px]">
          {(symbols ? SYMBOLS : LETTERS).map((row, i) => (
            <div key={row} className="flex justify-center gap-[6px] px-[3px]">
              {i === 2 &&
                (symbols ? (
                  <Key onPress={() => setSymbols(false)} className={`${DARK} w-[42px] text-sm`}>
                    ABC
                  </Key>
                ) : (
                  <Key onPress={tapShift} className={`${shift !== 'off' ? 'bg-white' : 'bg-[#ACB1BA]'} w-[42px]`} label="Shift">
                    <ArrowBigUp className={`w-5 h-5 ${shift !== 'off' ? 'fill-current' : ''} ${shift === 'lock' ? 'underline' : ''}`} />
                  </Key>
                ))}
              {i === 2 && <span className="w-1" />}
              {[...row].map((c) => (
                <Key key={c} onPress={() => (symbols ? type(field, c) : typeChar(c))} className={`${LIGHT} flex-1 max-w-[34px] ${i === 1 && !symbols ? '' : ''}`}>
                  {shift !== 'off' && !symbols ? c.toUpperCase() : c}
                </Key>
              ))}
              {i === 2 && <span className="w-1" />}
              {i === 2 && back}
            </div>
          ))}
          <div className="flex gap-[6px] px-[3px]">
            <Key onPress={() => setSymbols((s) => !s)} className={`${DARK} w-[46px]`}>
              {symbols ? 'ABC' : '123'}
            </Key>
            {layout === 'email' ? (
              <Key onPress={() => type(field, '@')} className={`${LIGHT} w-[42px] !text-lg`}>
                @
              </Key>
            ) : (
              <Key onPress={() => undefined} className={`${DARK} w-[42px]`} label="Language">
                <Globe className="w-5 h-5" />
              </Key>
            )}
            <Key onPress={() => type(field, ' ')} className={`${LIGHT} flex-1 !text-[15px]`}>
              space
            </Key>
            {layout === 'email' && (
              <Key onPress={() => type(field, '.')} className={`${LIGHT} w-[42px]`}>
                .
              </Key>
            )}
            <Key onPress={enter} className={`${ret === 'return' ? DARK : 'bg-[#0A84FF] text-white text-[15px]'} w-[88px] capitalize`}>
              {ret}
            </Key>
          </div>
        </div>
      )}
      {/* Bottom bar: home indicator, like the real one */}
      <div className="mt-auto pb-1.5 px-5 flex items-end justify-between text-[#3a3a3c]">
        <Globe className="w-6 h-6 opacity-0" aria-hidden="true" />
        <span className="w-[134px] h-[5px] rounded-full bg-black/80" aria-hidden="true" />
        <Mic className="w-5 h-5 opacity-0" aria-hidden="true" />
      </div>
    </div>
  );
};

/** Watches the frame for a focused text box: the field the keyboard types into, or null */
export const useFocusedField = (frame: React.RefObject<HTMLElement | null>, enabled: boolean) => {
  const [field, setField] = useState<Field | null>(null);
  useEffect(() => {
    if (!enabled) {
      setField(null);
      return;
    }
    const inFrame = (el: Element | null) => Boolean(el && frame.current?.contains(el));
    const onIn = (e: FocusEvent) => {
      const t = e.target as Element;
      if (inFrame(t) && isTypable(t)) setField(t);
    };
    const onOut = () => {
      // Moving to another field keeps it open; anything else closes it
      window.setTimeout(() => {
        const a = document.activeElement;
        setField(inFrame(a) && isTypable(a) ? (a as Field) : null);
      }, 0);
    };
    document.addEventListener('focusin', onIn);
    document.addEventListener('focusout', onOut);
    // Focus events don't fire while the browser window itself isn't focused: a tap in the phone checks too
    const onTap = (e: Event) => {
      if (!inFrame(e.target as Element) || (e.target as Element).closest('[data-virtual-keyboard]')) return;
      onOut();
    };
    document.addEventListener('click', onTap, true);
    const a = document.activeElement;
    if (inFrame(a) && isTypable(a)) setField(a as Field);
    return () => {
      document.removeEventListener('focusin', onIn);
      document.removeEventListener('focusout', onOut);
      document.removeEventListener('click', onTap, true);
    };
  }, [enabled, frame]);
  // The field went away (its screen closed)
  useEffect(() => {
    if (!field) return;
    const t = window.setInterval(() => {
      if (!field.isConnected) setField(null);
    }, 300);
    return () => window.clearInterval(t);
  }, [field]);
  /** Done / search / go: the field lets go and the keyboard closes */
  const close = () => {
    field?.blur();
    setField(null);
  };
  return [field, close] as const;
};
