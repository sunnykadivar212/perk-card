import { forwardRef } from 'react';

const VARIANTS = {
  primary:
    'bg-brand text-white hover:bg-brand-dark shadow-sm active:scale-[0.98]',
  secondary:
    'bg-brand-light text-brand-fg border border-brand/25 hover:brightness-110 active:scale-[0.98]',
  outline:
    'border border-line bg-card text-ink hover:bg-surface active:scale-[0.98]',
  accent:
    'bg-accent text-[#111612] hover:brightness-95 font-semibold shadow-sm active:scale-[0.98]',
  ghost: 'text-ink hover:bg-surface active:scale-[0.98]',
  danger:
    'bg-danger text-white hover:brightness-95 shadow-sm active:scale-[0.98]',
};

const SIZES = {
  sm: 'min-h-[36px] px-3.5 py-1.5 text-sm rounded-xl',
  md: 'min-h-[44px] px-5 py-2.5 text-sm rounded-xl',
  lg: 'min-h-[48px] px-6 py-3 text-base rounded-2xl',
};

export const Button = forwardRef(function Button(
  {
    children,
    variant = 'primary',
    size = 'md',
    className = '',
    type = 'button',
    disabled = false,
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
});
