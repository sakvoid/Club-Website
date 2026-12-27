import React from 'react';

interface SectionHeadingProps {
  index?: string;
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const SectionHeading: React.FC<SectionHeadingProps> = ({
  index,
  eyebrow,
  title,
  description,
  action,
  className = '',
}) => {
  return (
    <div
      className={`flex flex-col gap-6 md:flex-row md:items-end md:justify-between border-b border-[var(--sx-border)] pb-7 ${className}`}
    >
      <div className="max-w-2xl">
        {(index || eyebrow) && (
          <div className="font-mono-tech text-xs text-[var(--sx-muted)] flex items-center gap-2.5 mb-3">
            {index && <span>{index}.</span>}
            {index && eyebrow && <span aria-hidden="true">/</span>}
            {eyebrow && <span>{eyebrow}</span>}
          </div>
        )}
        <h2 className="font-display sx-text-balance text-[clamp(2rem,3.8vw,3.25rem)] font-semibold leading-[1.03] tracking-[-0.03em] text-[var(--sx-fg)]">
          {title}
        </h2>
        {description && (
          <p className="mt-4 text-[15px] leading-[1.6] text-[var(--sx-muted)] max-w-[60ch]">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};
