import React from 'react';

interface SceptixLogoProps {
  className?: string;
  variant?: 'solid' | 'wireframe' | 'accent';
  strokeWidth?: number;
  title?: string;
}

/**
 * Renders the official SCEPTIX club logo (/assets/sceptix-logo.png)
 * downloaded directly from sceptix-club.github.io/website-assets/icons/logo_png.png.
 * Adapts automatically between pure black (light mode) and crisp white (dark mode)
 * via CSS inversion, with an optional FOSS-green tinted mask variant.
 */
export const SceptixLogo: React.FC<SceptixLogoProps> = ({
  className = '',
  variant = 'solid',
  title = 'SCEPTIX logo',
}) => {
  if (variant === 'accent') {
    return (
      <span
        role={title ? 'img' : undefined}
        aria-label={title || undefined}
        aria-hidden={title ? undefined : true}
        className={`inline-block bg-[var(--sx-foss)] ${className}`}
        style={{
          maskImage: 'url(/assets/sceptix-logo.png)',
          WebkitMaskImage: 'url(/assets/sceptix-logo.png)',
          maskSize: 'contain',
          WebkitMaskSize: 'contain',
          maskRepeat: 'no-repeat',
          WebkitMaskRepeat: 'no-repeat',
          maskPosition: 'center',
          WebkitMaskPosition: 'center',
        }}
      />
    );
  }

  return (
    <img
      src="/assets/sceptix-logo.png"
      alt={title}
      aria-hidden={title ? undefined : true}
      draggable={false}
      className={`object-contain select-none sx-logo-ink ${
        variant === 'wireframe' ? 'opacity-[0.16] dark:opacity-[0.14]' : 'opacity-100'
      } ${className}`}
    />
  );
};
