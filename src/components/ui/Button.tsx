import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'foss';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'sx-btn sx-btn-primary',
  secondary: 'sx-btn sx-btn-secondary',
  ghost: 'sx-btn sx-btn-ghost',
  foss: 'sx-btn sx-btn-foss',
};

const sizeStyles: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'min-h-[38px] px-4 py-1.5 text-xs',
  md: 'min-h-[44px] px-5 py-2.5 text-sm',
  lg: 'min-h-[50px] px-7 py-3 text-sm',
};

/**
 * Kinetic architectural button featuring smooth upward curtain fill sweep,
 * crisp monochrome/FOSS-green inversion, and tactile micro-press spring.
 */
export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  type = 'button',
  ...props
}) => {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2.5 font-medium tracking-[-0.01em] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
