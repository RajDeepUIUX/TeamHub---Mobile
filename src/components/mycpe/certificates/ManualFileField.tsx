import React, { useRef, useState } from 'react';
import { Camera, CircleAlert, Eye, FolderOpen, Images, Loader2, RefreshCw, UploadCloud } from 'lucide-react';
import { BottomSheet } from '../../common/BottomSheet';
import { ACCEPT, CertFile, formatSize, UPLOAD_ERROR_TEXT } from './certModel';
import { FileBadge } from './CertificateViewer';
import { McErrorText, McSheetHandle } from './McFormControls';

const SOURCES = [
  ['files', 'Browse Files', FolderOpen],
  ['photos', 'Choose from Photos', Images],
  ['camera', 'Take a Photo', Camera],
] as const;

/**
 * Add Certificate Manually: the one certificate file. Empty placeholder first, then the file with Replace.
 * A file that failed can be replaced, or retried when the upload itself failed.
 */
export const ManualFileField: React.FC<{
  file: CertFile;
  error?: string;
  onPick: (f: File) => void;
  onRetry: () => void;
  onView: () => void;
}> = ({ file, error, onPick, onRetry, onView }) => {
  const [choosing, setChoosing] = useState(false);
  const choose = () => setChoosing(true);
  const failed = file.status === 'error';

  return (
    <section data-error-key="file" aria-label="Certificate">
      <h3 className="mb-2 text-[14px] leading-5 font-semibold text-mc-ink">
        Certificate <span className="text-mc-error">*</span>
      </h3>

      {file.status === 'empty' ? (
        <button
          type="button"
          onClick={choose}
          aria-haspopup="dialog"
          className={`w-full px-4 py-5 rounded-xl border-[1.5px] border-dashed flex flex-col items-center text-center cursor-pointer active:bg-mc-primary-soft ${
            error ? 'border-mc-error bg-[#FFFBFA]' : 'border-[#C4BAF7] bg-[#F8F7FE]'
          }`}
        >
          <span className="w-11 h-11 rounded-full bg-white text-mc-primary flex items-center justify-center shadow-[0_1px_3px_rgba(16,24,40,0.08)]">
            <UploadCloud className="w-5 h-5 stroke-[1.8]" aria-hidden="true" />
          </span>
          <span className="mt-2.5 text-[14px] leading-5 font-semibold text-mc-ink-2">Upload your certificate</span>
          <span className="mt-0.5 text-xs leading-4 text-mc-muted">PDF, JPG or PNG · Max 20 MB</span>
          <span className="mt-3 h-9 px-4 rounded-lg border border-mc-primary bg-white text-sm font-semibold text-mc-primary flex items-center">Add Certificate</span>
        </button>
      ) : (
        <div className={`p-3 rounded-xl border flex items-center gap-3 ${failed ? 'border-[#FDA29B] bg-[#FFFBFA]' : 'border-[#DAD5F9] bg-[#F8F7FE]'}`}>
          <FileBadge file={file} />
          <div className="flex-1 min-w-0">
            <p className="text-sm leading-5 font-medium text-mc-ink-2 truncate">{file.name}</p>
            {file.status === 'uploading' ? (
              <p className="flex items-center gap-1 text-xs leading-4 text-mc-muted">
                <Loader2 className="w-3 h-3 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                Uploading…
              </p>
            ) : failed ? (
              <p className="flex items-start gap-1 text-xs leading-4 font-medium text-mc-error">
                <CircleAlert className="w-3 h-3 mt-px shrink-0" aria-hidden="true" />
                {file.error ? UPLOAD_ERROR_TEXT[file.error] : 'This file could not be uploaded.'}
              </p>
            ) : (
              <p className="text-xs leading-4 text-mc-muted">
                {file.kind} · {formatSize(file.size)}
              </p>
            )}
          </div>
          {file.status === 'uploaded' && (
            <button type="button" onClick={onView} aria-label={`View Certificate: ${file.name}`} className="w-10 h-10 -my-1 flex items-center justify-center text-mc-primary cursor-pointer">
              <Eye className="w-5 h-5 stroke-[1.7]" />
            </button>
          )}
          {failed && file.error === 'upload' && (
            <button type="button" onClick={onRetry} aria-label={`Retry ${file.name}`} className="w-10 h-10 -my-1 flex items-center justify-center text-mc-primary cursor-pointer">
              <RefreshCw className="w-[18px] h-[18px] stroke-[1.8]" />
            </button>
          )}
          {file.status !== 'uploading' && (
            <button type="button" onClick={choose} aria-haspopup="dialog" className="h-10 -my-1 px-1 text-sm font-semibold text-mc-primary cursor-pointer">
              Replace
            </button>
          )}
        </div>
      )}
      {/* A file that failed already says why */}
      <McErrorText message={failed ? undefined : error} />

      <FileSourceSheet open={choosing} title={file.status === 'empty' ? 'Add Certificate' : 'Replace Certificate'} onClose={() => setChoosing(false)} onPick={onPick} />
    </section>
  );
};

/** Where the file comes from; the hidden inputs stay mounted so the system picker opens straight from the tap */
export const FileSourceSheet: React.FC<{ open: boolean; title: string; onClose: () => void; onPick: (f: File) => void }> = ({ open, title, onClose, onPick }) => {
  const inputs = { files: useRef<HTMLInputElement>(null), photos: useRef<HTMLInputElement>(null), camera: useRef<HTMLInputElement>(null) };
  const onPicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) onPick(f);
    e.target.value = '';
  };
  const pick = (from: keyof typeof inputs) => {
    inputs[from].current?.click();
    onClose();
  };
  return (
    <>
      <input ref={inputs.files} type="file" accept={ACCEPT} className="hidden" onChange={onPicked} aria-hidden="true" tabIndex={-1} data-source="files" />
      <input ref={inputs.photos} type="file" accept="image/jpeg,image/png" className="hidden" onChange={onPicked} aria-hidden="true" tabIndex={-1} />
      <input ref={inputs.camera} type="file" accept="image/jpeg,image/png" capture="environment" className="hidden" onChange={onPicked} aria-hidden="true" tabIndex={-1} />
      <BottomSheet isOpen={open} onClose={onClose} maxHeight="max-h-[70%]" className="font-mc text-mc-ink">
        <McSheetHandle />
        <h2 className="px-4 pt-3 text-lg leading-7 font-semibold">{title}</h2>
        <p className="px-4 text-[12px] leading-5 text-mc-muted">PDF, JPG or PNG · Max 20 MB</p>
        <ul className="px-4 pt-3 space-y-2" style={{ paddingBottom: 'calc(var(--safe-bottom) + 24px)' }}>
          {SOURCES.map(([id, label, Icon]) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => pick(id)}
                className="w-full min-h-14 px-3 rounded-xl border border-mc-line bg-white flex items-center gap-3 text-left text-base font-medium text-mc-ink-2 active:bg-mc-page cursor-pointer"
              >
                <span className="w-10 h-10 rounded-lg bg-mc-primary-tint text-mc-primary flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 stroke-[1.7]" aria-hidden="true" />
                </span>
                {label}
              </button>
            </li>
          ))}
        </ul>
      </BottomSheet>
    </>
  );
};
