import React from 'react';

interface TiyaLogoProps {
  className?: string;
  showWordmark?: boolean;
}

export const TiyaLogo: React.FC<TiyaLogoProps> = ({
  className = 'h-9 w-9',
  showWordmark = true,
}) => {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id="tiyaBrandGrad"
            x1="8"
            y1="8"
            x2="56"
            y2="56"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#312E81" />
            <stop offset="55%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#06B6D4" />
          </linearGradient>
          <pattern
            id="tiyaBrandChecker"
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
          >
            <rect width="4" height="4" fill="#FFFFFF" fillOpacity="0.22" />
            <rect x="4" y="4" width="4" height="4" fill="#FFFFFF" fillOpacity="0.22" />
          </pattern>
        </defs>
        <rect x="4" y="4" width="56" height="56" rx="16" fill="url(#tiyaBrandGrad)" />
        <rect x="10" y="10" width="44" height="44" rx="12" fill="url(#tiyaBrandChecker)" />
        <path
          d="M32 16C27.58 16 24 19.58 24 24C24 28.42 27.58 32 32 32C36.42 32 40 28.42 40 24C40 19.58 36.42 16 32 16ZM20 46C20 39.92 25.37 35 32 35C38.63 35 44 39.92 44 46V48H20V46Z"
          fill="#FFFFFF"
        />
        <path
          d="M47 14L48.6 17.4L52 19L48.6 20.6L47 24L45.4 20.6L42 19L45.4 17.4L47 14Z"
          fill="#22D3EE"
        />
      </svg>
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
            Tiya{' '}
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 bg-clip-text text-transparent dark:from-indigo-400 dark:via-violet-400 dark:to-cyan-400">
              BG Remover
            </span>
          </span>
        </span>
      )}
    </span>
  );
};
