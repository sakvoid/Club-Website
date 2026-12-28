import React from 'react';
import { PixelButton } from './PixelButton';
import type { PixelButtonSize, PixelButtonVariant } from './PixelButton';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: PixelButtonVariant;
  size?: PixelButtonSize;
}

/**
 * Shared site Button backed by the interactive PixelButton system:
 * stepped pixel-chamfer silhouette, pointer-seeded pixel flood hover fill,
 * cursor sparkle wake, and detaching corner pixel pips.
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
    <PixelButton variant={variant} size={size} className={className} type={type} {...props}>
      {children}
    </PixelButton>
  );
};
