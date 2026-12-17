import React from 'react';

interface BrandLogoProps {
  onClick?: () => void;
  size?: 'sm' | 'md';
}

export function BrandLogo({ onClick, size = 'md' }: BrandLogoProps) {
  const iconSize = size === 'sm' ? 22 : 26;
  const textClass = size === 'sm' ? 'text-base' : 'text-lg';

  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] rounded-md"
    >
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="28" height="28" rx="7" fill="#15803D" />
        <path
          d="M20.5 7.5C15.5 7.5 11.2 9.8 9.2 14.3C8.5 15.9 8.3 17.7 8.4 19.6C10.3 19.7 12.1 19.5 13.7 18.8C18.2 16.8 20.5 12.5 20.5 7.5Z"
          fill="#FFFFFF"
        />
        <path
          d="M8.5 19.5L15.2 12.8"
          stroke="#15803D"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
      <span className={`font-display font-bold tracking-tight text-[#111C15] ${textClass}`}>
        FoodBridge
      </span>
    </button>
  );
}
