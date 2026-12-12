interface UecLogoProps {
  size?: 'lg' | 'md' | 'sm';
  className?: string;
}

export function UecLogo({ size = 'lg', className = '' }: UecLogoProps) {
  const sizeClass = {
    lg: 'h-[96px] w-auto',
    md: 'h-[68px] w-auto',
    sm: 'h-[54px] w-auto',
  }[size];

  return (
    <img
      src="/assets/aistudio/uec_logo_official_d32b3238.png"
      alt="University of East Capital"
      referrerPolicy="no-referrer"
      className={`${sizeClass} object-contain object-left select-none pointer-events-none shrink-0 ${className}`}
    />
  );
}
