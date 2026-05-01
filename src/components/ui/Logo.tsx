interface LogoProps {
  size?: number;
  variant?: 'full' | 'mark';
  className?: string;
}

export function Logo({ size = 48, variant = 'full', className = '' }: LogoProps) {
  if (variant === 'mark') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
      >
        <rect width="64" height="64" rx="16" fill="#006af8" />
        <path
          d="M20 22 L32 14 L44 22 L44 34 C44 42 38 48 32 50 C26 48 20 42 20 34 Z"
          fill="white"
        />
        <path
          d="M28 30 L31 33 L37 26"
          stroke="#006af8"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <div className={`flex items-center gap-3 ${className}`} dir="ltr">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect width="64" height="64" rx="16" fill="#006af8" />
        <path
          d="M20 22 L32 14 L44 22 L44 34 C44 42 38 48 32 50 C26 48 20 42 20 34 Z"
          fill="white"
        />
        <path
          d="M28 30 L31 33 L37 26"
          stroke="#006af8"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div className="flex flex-col leading-none">
        <span className="text-xl font-extrabold tracking-tight text-brand">
          SAVOIA
        </span>
        <span className="text-xs font-semibold tracking-[0.3em] text-gray-500 mt-1">
          COACH
        </span>
      </div>
    </div>
  );
}
