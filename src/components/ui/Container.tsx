import React from 'react';

interface ContainerProps {
  children: React.ReactNode;
  className?: string;
  size?: 'default' | 'wide' | 'narrow';
}

export const Container: React.FC<ContainerProps> = ({
  children,
  className = '',
  size = 'default',
}) => {
  const maxWidth =
    size === 'wide'
      ? 'max-w-[1440px]'
      : size === 'narrow'
        ? 'max-w-[960px]'
        : 'max-w-[1280px]';

  return (
    <div className={`mx-auto w-full ${maxWidth} px-5 sm:px-8 lg:px-12 ${className}`}>
      {children}
    </div>
  );
};
