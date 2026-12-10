import React, { useRef, useState } from 'react';
import { LANGUAGES, useI18n } from '../i18n';

// ── Shared UI primitives ─────────────────────────────────────────────────────

export function LanguageSwitcher() {
  const { language, setLanguage, t } = useI18n();
  return (
    <label className="language-switcher">
      <span className="sr-only">{t('Language')}</span>
      <select className="input input-sm" aria-label={t('Language')} value={language} onChange={e => setLanguage(e.target.value as 'en' | 'pl' | 'de')}>
        {LANGUAGES.map(item => <option key={item.code} value={item.code}>{item.native}</option>)}
      </select>
    </label>
  );
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  const { t } = useI18n();
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{t(title)}</h3>
          <button className="icon-btn" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  const { t } = useI18n();
  return <label className="field"><span>{t(label)}</span>{children}</label>;
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const { t } = useI18n();
  return <input className="input" {...props} placeholder={props.placeholder ? t(props.placeholder) : undefined} />;
}
export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { t } = useI18n();
  return <textarea className="input" rows={3} {...props} placeholder={props.placeholder ? t(props.placeholder) : undefined} />;
}
export type SelectOption = string | { value: string; label: string; localized?: boolean };

export function Select({ options, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { options: SelectOption[] }) {
  const { t } = useI18n();
  return (
    <select className="input" {...props}>
      {options.map(option => {
        const value = typeof option === 'string' ? option : option.value;
        const label = typeof option === 'string' ? option : option.label;
        const displayLabel = typeof option === 'string' || option.localized ? t(label) : label;
        return <option key={value} value={value}>{displayLabel}</option>;
      })}
    </select>
  );
}

export function Badge({ children, tone, localized = false }: { children: React.ReactNode; tone?: string; localized?: boolean }) {
  const { t } = useI18n();
  const content = localized && typeof children === 'string' ? t(children) : children;
  return <span className={`badge ${tone || ''}`}>{content}</span>;
}

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="empty">
      <div className="empty-icon">✦</div>
      <h3>{t(title)}</h3>
      {hint && <p>{t(hint)}</p>}
      {action}
    </div>
  );
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read image data.'));
    reader.onerror = () => reject(new Error('Could not read image data.'));
    reader.readAsDataURL(blob);
  });
}

async function prepareImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Only image files are allowed.');
  if (file.size > 16 * 1024 * 1024) throw new Error('Image is too large (max 16 MB before optimization).');

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('This image could not be opened.'));
      image.src = objectUrl;
    });
    const longestSide = Math.max(image.naturalWidth, image.naturalHeight);
    if (!longestSide) throw new Error('This image has invalid dimensions.');
    if (file.size <= 350 * 1024 && longestSide <= 1280) return readBlobAsDataUrl(file);

    const scale = Math.min(1, 1280 / longestSide);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Image optimization is unavailable in this browser.');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const toBlob = (type: string) => new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, 0.82));
    let optimized = await toBlob('image/webp');
    if (!optimized || optimized.type !== 'image/webp') optimized = await toBlob('image/jpeg');
    if (!optimized) throw new Error('Could not optimize this image. Try a smaller file.');
    return readBlobAsDataUrl(optimized);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function ImageUpload({ images, onChange, label }: { images: string[]; onChange: (imgs: string[]) => void; label?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const { t } = useI18n();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    setError('');
    setBusy(true);
    const prepared: string[] = [];
    const errors: string[] = [];
    for (const file of Array.from(files)) {
      try { prepared.push(await prepareImage(file)); }
      catch (e) { errors.push(e instanceof Error ? e.message : 'Could not process image.'); }
    }
    if (prepared.length) onChange([...images, ...prepared]);
    if (errors.length) setError(errors[0]);
    setBusy(false);
    if (ref.current) ref.current.value = '';
  };
  return (
    <div className="upload">
      <div className="upload-row">
        {images.map((src, i) => (
          <div key={i} className="upload-thumb">
            <img src={src} alt={t('Reference image {number}', { number: i + 1 })} />
            <button type="button" className="thumb-x" onClick={() => onChange(images.filter((_, j) => j !== i))} aria-label={t('Remove image')}>✕</button>
          </div>
        ))}
        <button type="button" className="upload-add" disabled={busy} onClick={() => ref.current?.click()}>
          <span>{busy ? '…' : '+'}</span><small>{busy ? t('Optimizing') : t(label || 'Add image')}</small>
        </button>
      </div>
      <input ref={ref} type="file" accept="image/*" multiple hidden onChange={e => add(e.target.files)} />
      <p className="muted small">{t('Large images are resized and optimized to fit browser storage.')}</p>
      {error && <p className="error">{t(error)}</p>}
    </div>
  );
}

export function Toast({ msg }: { msg: string }) {
  const { t } = useI18n();
  return msg ? <div className="toast">{t(msg)}</div> : null;
}

export function useToast() {
  const [msg, setMsg] = useState('');
  const show = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 2600); };
  return { msg, show };
}

export function SearchBar({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const { t } = useI18n();
  return <input className="input search" value={value} onChange={e => onChange(e.target.value)} placeholder={t(placeholder || 'Search…')} />;
}

export function ConfirmButton({ label, onConfirm, className }: { label: string; onConfirm: () => void; className?: string }) {
  const [armed, setArmed] = useState(false);
  const { t } = useI18n();
  if (!armed) return <button className={className || 'btn btn-danger'} onClick={() => setArmed(true)}>{t(label)}</button>;
  return (
    <span className="confirm-inline">
      <button className="btn btn-danger" onClick={onConfirm}>{t('Confirm?')}</button>
      <button className="btn" onClick={() => setArmed(false)}>{t('Cancel')}</button>
    </span>
  );
}

export function PageHead({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="page-head">
      <div>
        <h1>{t(title)}</h1>
        {subtitle && <p>{t(subtitle)}</p>}
      </div>
      {action}
    </div>
  );
}
