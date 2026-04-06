import React from 'react';
import { cn } from '../lib/utils';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'tertiary' | 'ghost';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  fullWidth?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', fullWidth, ...props }, ref) => {
    const variants = {
      primary: 'bg-primary-container text-white shadow-lg shadow-primary/20 hover:bg-primary transition-all active:scale-[0.98]',
      secondary: 'bg-surface-container-low text-primary border border-outline-variant hover:bg-surface-container-high transition-all active:scale-[0.98]',
      tertiary: 'text-primary font-bold uppercase tracking-widest text-[10px] hover:opacity-80 transition-opacity',
      ghost: 'text-on-surface-variant hover:bg-surface-low transition-all rounded-full p-2',
    };

    const sizes = {
      sm: 'px-3 py-1.5 text-xs',
      md: 'px-6 py-3 text-sm font-semibold',
      lg: 'px-8 py-4 text-base font-bold',
      xl: 'px-10 py-5 text-lg font-extrabold',
    };

    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center rounded-xl transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none',
          variants[variant],
          variant !== 'tertiary' && variant !== 'ghost' && sizes[size],
          fullWidth && 'w-full',
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = 'Button';
