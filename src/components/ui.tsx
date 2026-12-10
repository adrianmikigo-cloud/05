import React, { useRef, useState } from 'react';

// ── Shared UI primitives ─────────────────────────────────────────────────────

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className="input" {...props} />;
}
export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className="input" rows={3} {...props} />;
}
export function Select({ options, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { options: string[] }) {
  return (
    <select className="input" {...props}>
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

export function Badge({ children, tone }: { children: React.ReactNode; tone?: string }) {
  return <span className={`badge ${tone || ''}`}>{children}</span>;
}

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon">✦</div>
      <h3>{title}</h3>
      {hint && <p>{hint}</p>}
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
            <img src={src} alt={`reference ${i + 1}`} />
            <button type="button" className="thumb-x" onClick={() => onChange(images.filter((_, j) => j !== i))} aria-label="Remove image">✕</button>
          </div>
        ))}
        <button type="button" className="upload-add" disabled={busy} onClick={() => ref.current?.click()}>
          <span>{busy ? '…' : '+'}</span><small>{busy ? 'Optimizing' : label || 'Add image'}</small>
        </button>
      </div>
      <input ref={ref} type="file" accept="image/*" multiple hidden onChange={e => add(e.target.files)} />
      <p className="muted small">Large images are resized and optimized to fit browser storage.</p>
      {error && <p className="error">{error}</p>}
    </div>
  );
}

export function Toast({ msg }: { msg: string }) {
  return msg ? <div className="toast">{msg}</div> : null;
}

export function useToast() {
  const [msg, setMsg] = useState('');
  const show = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 2600); };
  return { msg, show };
}

export function SearchBar({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return <input className="input search" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder || 'Search…'} />;
}

export function ConfirmButton({ label, onConfirm, className }: { label: string; onConfirm: () => void; className?: string }) {
  const [armed, setArmed] = useState(false);
  if (!armed) return <button className={className || 'btn btn-danger'} onClick={() => setArmed(true)}>{label}</button>;
  return (
    <span className="confirm-inline">
      <button className="btn btn-danger" onClick={onConfirm}>Confirm?</button>
      <button className="btn" onClick={() => setArmed(false)}>Cancel</button>
    </span>
  );
}

export function PageHead({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
