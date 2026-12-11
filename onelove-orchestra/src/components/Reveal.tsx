import { CSSProperties, PropsWithChildren } from 'react';
import { useInView } from '../hooks';
import { Diamond, Heart } from './Separator';

type RevealProps = PropsWithChildren<{
  delay?: number;
  className?: string;
  as?: 'div' | 'section' | 'li' | 'article' | 'span';
}>;

export function Reveal({ children, delay = 0, className = '', as = 'div' }: RevealProps) {
  const { ref, inView } = useInView<HTMLDivElement>(0.14);
  const Tag = as as 'div';
  return (
    <Tag
      ref={ref}
      className={`reveal ${inView ? 'is-in' : ''} ${className}`}
      style={{ '--reveal-delay': `${delay}ms` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}

export function SectionHead({
  index,
  kicker,
  title,
  lead,
  align = 'left',
}: {
  index: string;
  kicker: string;
  title: React.ReactNode;
  lead?: React.ReactNode;
  align?: 'left' | 'center';
}) {
  return (
    <Reveal className={`section-head section-head--${align}`}>
      <div className="section-head__meta">
        <span className="index">{index}</span>
        <span className="kicker">{kicker}</span>
      </div>
      <h2 className="section-head__title">{title}</h2>
      {lead ? <p className="section-head__lead">{lead}</p> : null}
    </Reveal>
  );
}

export function Marquee({
  items,
  speed = 34,
  reverse = false,
  variant = 'line',
  glyph = 'diamond',
}: {
  items: string[];
  speed?: number;
  reverse?: boolean;
  variant?: 'line' | 'outline';
  glyph?: 'diamond' | 'heart';
}) {
  const content = (
    <>
      {items.map((item, index) => (
        <span className="marquee__item" key={`${item}-${index}`}>
          {item}
          <em aria-hidden="true" className="marquee__glyph">
            {glyph === 'heart' ? <Heart size={12} /> : <Diamond size={11} />}
          </em>
        </span>
      ))}
    </>
  );
  return (
    <div className={`marquee marquee--${variant}`} aria-hidden="true">
      <div
        className={`marquee__track ${reverse ? 'marquee__track--rev' : ''}`}
        style={{ animationDuration: `${speed}s` }}
      >
        <div className="marquee__group">{content}</div>
        <div className="marquee__group">{content}</div>
      </div>
    </div>
  );
}
