import React from 'react';
import { cn } from '../lib/utils';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  icon?: React.ReactNode;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, icon, error, ...props }, ref) => {
    return (
      <div className="space-y-2 w-full">
        {label && (
          <label className="block text-[11px] font-bold text-outline uppercase tracking-[0.15em] ml-1">
            {label}
          </label>
        )}
        <div className="relative group">
          {icon && (
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-outline group-focus-within:text-primary transition-colors">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            className={cn(
              'w-full bg-surface-low border-none rounded-xl py-4 text-on-surface focus:ring-2 focus:ring-primary/10 focus:bg-surface-lowest transition-all placeholder:text-outline/40 font-medium',
              icon ? 'pl-12 pr-5' : 'px-5',
              error && 'ring-2 ring-error/20',
              className
            )}
            {...props}
          />
        </div>
        {error && <p className="text-[10px] text-error font-bold ml-1">{error}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';
