import React, { useEffect, useRef, useState } from 'react';
import { Wifi, Battery } from 'lucide-react';
import { useTextSelection } from '../../hooks/useTextSelection';
import { KEYBOARD_HEIGHT, useFocusedField, VirtualKeyboard } from './VirtualKeyboard';

export type DeviceModel = 'iphone16' | 'pixel8' | 'iphonese';

interface MobileDeviceFrameProps {
  children: React.ReactNode;
  activeDevice?: DeviceModel;
  onDeviceChange?: (device: DeviceModel) => void;
  showThumbZoneOverlay?: boolean;
  onToggleThumbZone?: () => void;
  showTouchHitboxOverlay?: boolean;
  onToggleTouchHitbox?: () => void;
  /** Real phone: fill the screen with no bezel or fake status bar (the phone shows its own) */
  bare?: boolean;
  /** The app paints behind the status bar (MyCPE); screens keep clear of it with --safe-top / --safe-bottom */
  immersive?: boolean;
  /** Studio: a phone keyboard slides up when a text box is focused (a real phone opens its own) */
  keyboard?: boolean;
}

export const MobileDeviceFrame: React.FC<MobileDeviceFrameProps> = ({
  children,
  activeDevice = 'iphone16',
  showThumbZoneOverlay = false,
  showTouchHitboxOverlay = false,
  bare = false,
  immersive = false,
  keyboard = false,
}) => {
  const [currentTime] = useState('9:41');
  useTextSelection(!bare);
  const frameRef = useRef<HTMLDivElement>(null);
  const [field, closeKeyboard] = useFocusedField(frameRef, keyboard && !bare);
  // The screen got shorter: bring the field into view, as a phone does
  useEffect(() => {
    if (!field) return;
    const t = window.setTimeout(() => field.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
    return () => window.clearTimeout(t);
  }, [field]);

  if (bare) {
    return (
      <div
        data-app-frame
        className="relative w-full h-dvh bg-[#F8FAFC] text-[#1E293B] flex flex-col overflow-hidden"
        style={
          immersive
            ? ({ '--safe-top': 'env(safe-area-inset-top)', '--safe-bottom': 'env(safe-area-inset-bottom)' } as React.CSSProperties)
            : { paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }
        }
      >
        <div className="relative flex-1 min-h-0 overflow-hidden flex flex-col">{children}</div>
        {/* Portal target for all bottom sheets */}
        <div id="mobile-sheet-portal" className="absolute inset-0 z-40 pointer-events-none overflow-hidden" />
      </div>
    );
  }

  // Device dimensions
  const deviceSpecs = {
    iphone16: {
      name: 'iPhone 16 Pro',
      width: 'w-[393px]',
      height: 'h-[844px]',
      radius: 'rounded-[50px]',
      padding: 'p-3',
      island: true,
    },
    pixel8: {
      name: 'Pixel 8',
      width: 'w-[412px]',
      height: 'h-[850px]',
      radius: 'rounded-[44px]',
      padding: 'p-3',
      island: false,
    },
    iphonese: {
      name: 'iPhone SE (Compact)',
      width: 'w-[375px]',
      height: 'h-[740px]',
      radius: 'rounded-[36px]',
      padding: 'p-3',
      island: false,
    },
  };

  const current = deviceSpecs[activeDevice];

  return (
    <div className="flex flex-col items-center">
      {/* Device Hardware Bezel */}
      <div
        ref={frameRef}
        data-app-frame="studio"
        className={`relative ${current.width} ${current.height} bg-slate-950 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.5),0_0_0_12px_#1e293b,0_0_0_14px_#334155] ${current.radius} flex flex-col overflow-hidden transition-all duration-300 border border-slate-800`}
      >
        {/* iOS Status Bar */}
        <div
          className={`absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-7 pt-3.5 pb-2 text-xs font-semibold select-none pointer-events-none text-[#1E293B] ${immersive ? 'bg-transparent' : 'bg-white'}`}
        >
          <span className="tracking-tight text-[13px] font-bold">{currentTime}</span>

          {current.island && (
            <div className="w-24 h-5.5 rounded-full flex items-center justify-between px-2 mx-auto bg-black">
              <div className="w-2 h-2 rounded-full bg-slate-900" />
              <div className="w-2 h-2 rounded-full bg-slate-900" />
            </div>
          )}

          {!current.island && (
            <div className="w-3.5 h-3.5 rounded-full bg-black mx-auto ring-1 ring-slate-800" />
          )}

          <div className="flex items-center gap-1.5">
            <div className="flex items-end gap-0.5 h-3">
              <div className="w-0.75 h-1.5 bg-current rounded-xs" />
              <div className="w-0.75 h-2 bg-current rounded-xs" />
              <div className="w-0.75 h-2.5 bg-current rounded-xs" />
              <div className="w-0.75 h-3 bg-current rounded-xs" />
            </div>
            <Wifi className="w-3.5 h-3.5 text-current" />
            <Battery className="w-4 h-4 fill-current text-current" />
          </div>
        </div>

        {/* Screen Canvas Viewport */}
        <div
          className={`relative flex-1 bg-[#F8FAFC] overflow-hidden flex flex-col ${immersive ? '' : 'pt-10'}`}
          style={immersive ? ({ '--safe-top': '40px', '--safe-bottom': '0px' } as React.CSSProperties) : undefined}
        >
          {children}

          {/* Ergonomic Thumb Zone Overlay (Inspection Tool) */}
          {showThumbZoneOverlay && (
            <div className="absolute inset-0 z-50 pointer-events-none flex flex-col opacity-85 select-none font-mono text-xs">
              <div className="h-[30%] bg-blue-500/15 border-b-2 border-dashed border-blue-500/50 p-2 flex items-start justify-between text-blue-800 font-semibold">
                <span>Hard Reach (Top 30%)</span>
                <span>Context & Search</span>
              </div>
              <div className="h-[32%] bg-amber-500/15 border-b-2 border-dashed border-amber-500/50 p-2 flex items-start justify-between text-amber-900 font-semibold">
                <span>Stretch Zone (Middle 32%)</span>
                <span>Content & Cards</span>
              </div>
              <div className="h-[38%] bg-emerald-500/15 p-2 flex items-start justify-between text-emerald-900 font-semibold">
                <span>Natural Thumb Zone (Bottom 38%)</span>
                <span>Primary CTAs & Tabs</span>
              </div>
            </div>
          )}

          {/* Touch Target 44px Hitbox Guide Overlay */}
          {showTouchHitboxOverlay && (
            <div className="absolute inset-0 z-50 pointer-events-none border-4 border-dashed border-indigo-500/40 bg-indigo-500/5 p-2 flex items-end justify-start">
              <div className="bg-indigo-900/90 text-white text-[10px] px-2 py-1 rounded font-mono">
                Hitbox Inspector: Min 44×44px Target Rule Active
              </div>
            </div>
          )}
        </div>

        {/* Keyboard up: the screen ends where it starts */}
        {field && <div className="shrink-0" style={{ height: KEYBOARD_HEIGHT }} aria-hidden="true" />}

        {/* Portal Target for all Bottom Sheets - Covers Entire Device Screen. Sheets sit outside the screen canvas, so they get the same safe areas */}
        <div
          id="mobile-sheet-portal"
          className="absolute inset-x-0 top-0 z-40 pointer-events-none overflow-hidden"
          style={{ bottom: field ? KEYBOARD_HEIGHT : 0, ...(immersive ? ({ '--safe-top': '40px', '--safe-bottom': '0px' } as React.CSSProperties) : {}) }}
        />

        {field && <VirtualKeyboard field={field} onDone={closeKeyboard} />}
      </div>
    </div>
  );
};
