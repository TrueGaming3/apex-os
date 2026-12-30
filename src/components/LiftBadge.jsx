import React from 'react';

// A weight plate in the rank's metal: the badge for a lift's rank.
const METAL = {
  Iron: ['#A7AFBD', '#5B616D', '#2B2F37'],
  Bronze: ['#F0B583', '#B06A35', '#5A3113'],
  Silver: ['#F4F7FC', '#A9B2C1', '#5A6270'],
  Gold: ['#FFF0A8', '#E8B500', '#7C5600'],
  Platinum: ['#D5FFF7', '#3FC4B1', '#0F5A50'],
  Diamond: ['#DDF0FF', '#4A9DF0', '#0F3F7E'],
  Apex: ['#FFC3BC', '#FF453A', '#7A0D10'],
};

export function LiftBadge({ rank, size = 44 }) {
  const id = React.useId().replace(/:/g, '');
  const [hi, mid, lo] = METAL[rank] || METAL.Iron;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className="shrink-0" role="img" aria-label={`${rank} rank`}>
      <defs>
        <linearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={hi} />
          <stop offset="0.5" stopColor={mid} />
          <stop offset="1" stopColor={lo} />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="1" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={hi} />
          <stop offset="0.55" stopColor={mid} />
          <stop offset="1" stopColor={lo} />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="22" fill={`url(#${id}a)`} stroke={lo} strokeWidth="1" />
      <circle cx="24" cy="24" r="17.5" fill={`url(#${id}b)`} />
      {[0, 72, 144, 216, 288].map((a) => (
        <rect key={a} x="21" y="9.6" width="6" height="5.4" rx="2.7" fill="#0c0d12" opacity="0.7" transform={`rotate(${a} 24 24)`} />
      ))}
      <circle cx="24" cy="24" r="7.5" fill={`url(#${id}a)`} stroke={lo} strokeWidth="1" />
      <circle cx="24" cy="24" r="3.4" fill="#0c0d12" />
      <path d="M8 17 A18 18 0 0 1 22 6.4" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
