import React, { useEffect, useRef, useState } from 'react';
import { ChevronsDown } from 'lucide-react';
import { BottomSheet } from '../../common/BottomSheet';
import { McButton } from '../common/McUi';
import { TERMS_TITLE } from '../data/mycpeAuthData';
import TERMS_TEXT from '../data/termsOfUse.txt?raw';

/** The legal text as given: blocks split on blank lines; a short line with no closing full stop is a heading */
type Block = { kind: 'h' | 'sub' | 'p' | 'li'; text: string };
const isHeading = (line: string) => line.length <= 70 && !/[.;,]$/.test(line) && !line.includes(':') && !/^[\d(→a-z-]/.test(line) && !line.includes('@');
const BLOCKS: Block[] = TERMS_TEXT.replace(/\r/g, '')
  .split(/\n\s*\n/)
  .map((b) => b.split('\n').map((l) => l.trim()).filter(Boolean))
  .filter((lines) => lines.length)
  .flatMap((lines): Block[] => {
    if (lines.length === 1) {
      const [line] = lines;
      if (/:$/.test(line) && line.length <= 40) return [{ kind: 'sub', text: line }];
      return [{ kind: isHeading(line) ? 'h' : 'p', text: line }];
    }
    // Several lines in one block: the items of a list
    return lines.map((text, i) => ({ kind: i === 0 && /:$/.test(text) ? 'p' : 'li', text }));
  });

/** Emails and the site address become links */
const linked = (text: string) =>
  text.split(/([\w.+-]+@[\w-]+\.[\w.-]+|https?:\/\/[^\s)]+|www\.my-cpe\.com)/g).map((part, i) =>
    i % 2 ? (
      <a
        key={i}
        href={part.includes('@') ? `mailto:${part}` : part.startsWith('http') ? part : `https://${part}`}
        target="_blank"
        rel="noopener noreferrer"
        className="text-mc-primary underline underline-offset-[3px] break-all"
      >
        {part}
      </a>
    ) : (
      part
    ),
  );

/** "Go to Bottom" until the end has been reached, then "Accept" */
export const McTermsSheet: React.FC<{ isOpen: boolean; onClose: () => void; onAccept: () => void }> = ({ isOpen, onClose, onAccept }) => {
  const bodyRef = useRef<HTMLDivElement>(null);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    if (isOpen) setAtEnd(false);
  }, [isOpen]);

  const check = () => {
    const el = bodyRef.current;
    // Once the end has been seen, Accept stays
    if (el && el.scrollTop + el.clientHeight >= el.scrollHeight - 8) setAtEnd(true);
  };

  const siteLink = (text: string) => (
    <a href="https://my-cpe.com/" target="_blank" rel="noopener noreferrer" className="text-mc-primary underline underline-offset-[3px]">
      {text}
    </a>
  );

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} maxHeight="h-[92%]" className="font-mc overflow-hidden">
      <div className="pt-2.5 flex justify-center shrink-0">
        <span className="w-14 h-1 rounded-full bg-mc-line-strong" />
      </div>
      <div ref={bodyRef} onScroll={check} className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-4 pb-4">
        <h2 className="text-2xl leading-8 font-semibold text-mc-ink">{TERMS_TITLE}</h2>
        {BLOCKS.map((b, i) =>
          b.kind === 'h' ? (
            <h3 key={i} className={`${i ? 'mt-7' : 'mt-6'} text-lg leading-7 font-semibold text-mc-ink-2`}>
              {b.text}
            </h3>
          ) : b.kind === 'sub' ? (
            <h4 key={i} className="mt-4 text-[14px] leading-6 font-semibold text-mc-ink-2">
              {b.text}
            </h4>
          ) : b.kind === 'li' ? (
            <p key={i} className="mt-2 pl-4 relative text-[13.5px] leading-6 text-mc-ink-2 select-text">
              {!/^(\d+\.|[a-z]\)|→)/.test(b.text) && <span className="absolute left-0 top-[11px] w-1.5 h-1.5 rounded-full bg-mc-muted" aria-hidden="true" />}
              {linked(b.text)}
            </p>
          ) : (
            <p key={i} className="mt-3.5 text-[13.5px] leading-6 text-mc-ink-2 select-text">
              {linked(b.text)}
            </p>
          ),
        )}
        <p className="mt-9 text-xs leading-5 text-mc-muted">
          View all MYCPE ONE {siteLink('Terms of Services')} and {siteLink('Privacy Policy')}.
        </p>
      </div>
      <div className="shrink-0 px-4 pt-3 pb-6 bg-white">
        {atEnd ? (
          <McButton size="md" onClick={onAccept}>
            Accept
          </McButton>
        ) : (
          <McButton size="md" tone="soft" onClick={() => bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: 'smooth' })}>
            Go to Bottom
            <ChevronsDown className="w-5 h-5 text-mc-link" />
          </McButton>
        )}
      </div>
    </BottomSheet>
  );
};
