import { useId } from 'react';
import { cn } from '../lib/cn';

/**
 * A speech bubble holding </>, where the slash is an "i" that cuts through
 * the top edge. Drawn in the theme's two accents, so it follows light and
 * dark mode. Keep public/favicon.svg in step with this.
 */
export const LogoMark = ({ size = 32, className }: { size?: number; className?: string }) => {
  const gradient = useId();
  return (
    <svg width={size} height={size} viewBox="346 280 332 332" role="img" aria-label="IntHack" className={cn('shrink-0', className)}>
      <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1="362" y1="300" x2="662" y2="530">
        <stop offset="0" style={{ stopColor: 'rgb(var(--brand))' }} />
        <stop offset="1" style={{ stopColor: 'rgb(var(--brand-2))' }} />
      </linearGradient>
      <g fill="none" stroke={`url(#${gradient})`} strokeWidth="24" strokeLinejoin="round">
        {/* Bubble, with the top edge turning down into the slash */}
        <path d="M550 336L566 300H400A38 38 0 0 0 362 338V492A38 38 0 0 0 400 530H420V588L496 530H624A38 38 0 0 0 662 492V338A38 38 0 0 0 624 300H594" />
        {/* The rest of the slash: the dot and stem of an "i" */}
        <path d="M541.5 355L534.5 371M525.5 392L490 474" />
        <path d="M466 378L424 418L466 460M560 378L604 418L560 460" />
      </g>
    </svg>
  );
};

/** `height` is the mark's height in pixels. The name scales with it. */
export const Logo = ({ height = 32, className }: { height?: number; className?: string }) => (
  // The outer span takes show/hide classes without disturbing the row inside.
  <span className={cn('select-none', className)}>
    <span className="flex w-fit items-center" style={{ fontSize: height * 0.7, gap: height * 0.22 }}>
      <LogoMark size={height} />
      <span aria-hidden className="flex gap-[0.2em] font-bold leading-none tracking-[-0.02em]">
        <span>int</span>
        <span className="text-brand">hack</span>
      </span>
    </span>
  </span>
);

export default Logo;
