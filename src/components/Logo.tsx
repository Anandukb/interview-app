import { useTheme } from '../theme/ThemeProvider';
import { cn } from '../lib/cn';

interface LogoProps {
  /** Rendered height in pixels. Width follows the image's aspect ratio. */
  height?: number;
  className?: string;
  /** Include the tagline. Only legible from about 64px tall. */
  full?: boolean;
}

/** The dark files lighten the logo's navy, which would vanish on a dark page. */
export const Logo = ({ height = 32, className, full = false }: LogoProps) => {
  const { resolvedMode } = useTheme();
  return (
    <img
      src={`/logo${full ? '-full' : ''}-${resolvedMode}.webp`}
      alt="IntHack"
      style={{ height, width: 'auto' }}
      className={cn('max-w-none select-none object-contain', className)}
      draggable={false}
    />
  );
};

/** Icon only, for narrow headers. */
export const LogoMark = ({ size = 32, className }: { size?: number; className?: string }) => {
  const { resolvedMode } = useTheme();
  return (
    <img
      src={`/mark-${resolvedMode}.webp`}
      alt="IntHack"
      style={{ height: size, width: 'auto' }}
      className={cn('max-w-none select-none object-contain', className)}
      draggable={false}
    />
  );
};

export default Logo;
