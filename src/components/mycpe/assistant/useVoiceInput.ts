import { useEffect, useRef, useState } from 'react';

/**
 * Voice to text for the AI Assistant composer, with the browser's own speech recognition (Chrome, Edge, Safari).
 * Words arrive as they're recognised; nothing is sent. Where the browser has none (or with &voice=demo in the URL),
 * a sample sentence is "spoken" so the flow can still be tried.
 */

type Status = 'idle' | 'starting' | 'listening' | 'error';

interface Recognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

const recognitionClass = (): (new () => Recognition) | null => {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};
const forcedDemo = () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('voice') === 'demo';

const ERRORS: Record<string, string> = {
  'not-allowed': 'Microphone access is blocked. Allow it in your browser or phone settings to use voice.',
  'service-not-allowed': 'Microphone access is blocked. Allow it in your browser or phone settings to use voice.',
  'audio-capture': "We couldn't find a microphone. Check that one is connected.",
  network: 'Voice input needs an internet connection. Check your connection and try again.',
};

const SAMPLE = 'Suggest me IRS courses I can finish this month';
/** Longest single recording */
const MAX_SECONDS = 120;

export const useVoiceInput = (onText: (text: string) => void) => {
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [demo, setDemo] = useState(false);
  const rec = useRef<Recognition | null>(null);
  const base = useRef('');
  const final = useRef('');
  const wanted = useRef(false);
  const timers = useRef<number[]>([]);
  const quiet = useRef<number | undefined>(undefined);
  const textRef = useRef(onText);
  textRef.current = onText;

  const join = (...parts: string[]) => parts.map((p) => p.trim()).filter(Boolean).join(' ');
  const emit = (interim = '') => textRef.current(join(base.current, final.current, interim));
  const heard = () => {
    setSpeaking(true);
    window.clearTimeout(quiet.current);
    quiet.current = window.setTimeout(() => setSpeaking(false), 700);
  };
  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  const buzz = () => {
    try {
      navigator.vibrate?.(12);
    } catch {
      /* not on this device */
    }
  };

  // Elapsed time while listening, and the cap
  useEffect(() => {
    if (status !== 'listening') return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [status]);
  useEffect(() => {
    if (seconds >= MAX_SECONDS) stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds]);
  useEffect(() => () => {
    wanted.current = false;
    rec.current?.abort();
    clearTimers();
  }, []);

  const startDemo = () => {
    setDemo(true);
    setStatus('listening');
    const words = SAMPLE.split(' ');
    words.forEach((_, i) => {
      timers.current.push(
        window.setTimeout(() => {
          if (!wanted.current) return;
          heard();
          const said = words.slice(0, i + 1).join(' ');
          // The last few words are still being recognised
          if (i === words.length - 1) {
            final.current = said;
            emit();
          } else emit(said);
        }, 700 + i * 380)
      );
    });
  };

  /** `draft`: what's typed already; speech is added after it */
  const start = (draft: string) => {
    if (status === 'listening' || status === 'starting') return;
    base.current = draft;
    final.current = '';
    wanted.current = true;
    setError(null);
    setSeconds(0);
    setSpeaking(false);
    buzz();
    const R = recognitionClass();
    if (!R || forcedDemo()) return startDemo();
    setDemo(false);
    setStatus('starting');
    const r = new R();
    r.continuous = true;
    r.interimResults = true;
    r.lang = navigator.language || 'en-US';
    r.onstart = () => setStatus('listening');
    r.onresult = (e) => {
      heard();
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const piece = e.results[i][0].transcript;
        if (e.results[i].isFinal) final.current = join(final.current, piece);
        else interim += piece;
      }
      emit(interim);
    };
    r.onerror = (e) => {
      // A pause isn't a problem: it keeps listening
      if (e.error === 'no-speech' || e.error === 'aborted') return;
      // The browser's speech service can't be reached (often blocked on office networks): carry on with the sample voice
      if ((e.error === 'network' || e.error === 'language-not-supported') && wanted.current && !final.current) {
        r.onend = null;
        r.onresult = null;
        r.abort();
        rec.current = null;
        startDemo();
        return;
      }
      wanted.current = false;
      setError(ERRORS[e.error] ?? "Voice input stopped unexpectedly. Please try again.");
      setStatus('error');
    };
    r.onend = () => {
      // The browser stops after a while: carry on until the learner stops
      if (wanted.current) {
        try {
          r.start();
          return;
        } catch {
          /* falls through */
        }
      }
      emit();
      setStatus((s) => (s === 'error' ? s : 'idle'));
    };
    rec.current = r;
    try {
      r.start();
    } catch {
      setError("Voice input couldn't start. Please try again.");
      setStatus('error');
    }
  };

  /** Done: what was said stays in the box */
  function stop() {
    wanted.current = false;
    clearTimers();
    buzz();
    if (rec.current && !demo) rec.current.stop();
    else emit();
    rec.current = null;
    setSpeaking(false);
    setStatus('idle');
  }

  /** Cancel: back to what was typed before */
  const cancel = () => {
    wanted.current = false;
    clearTimers();
    rec.current?.abort();
    rec.current = null;
    textRef.current(base.current);
    setSpeaking(false);
    setStatus('idle');
  };

  return {
    status,
    active: status === 'listening' || status === 'starting',
    error,
    clearError: () => {
      setError(null);
      setStatus('idle');
    },
    seconds,
    speaking,
    demo,
    start,
    stop,
    cancel,
  };
};
