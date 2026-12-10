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

export function ImageUpload({ images, onChange, label }: { images: string[]; onChange: (imgs: string[]) => void; label?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const add = (files: FileList | null) => {
    if (!files) return;
    setError('');
    Array.from(files).forEach(f => {
      if (!f.type.startsWith('image/')) { setError('Only image files are allowed.'); return; }
      if (f.size > 4 * 1024 * 1024) { setError('Image too large (max 4 MB in demo mode).'); return; }
      const reader = new FileReader();
      reader.onload = () => onChange([...images, String(reader.result)]);
      reader.readAsDataURL(f);
    });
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
        <button type="button" className="upload-add" onClick={() => ref.current?.click()}>
          <span>+</span><small>{label || 'Add image'}</small>
        </button>
      </div>
      <input ref={ref} type="file" accept="image/*" multiple hidden onChange={e => add(e.target.files)} />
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
