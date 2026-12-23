import { motion } from 'framer-motion';

const GLYPHS = ['{ }', '=>', '( )', ';', '[ ]', '&&', '</>', '??', '===', '++'];

/** Bits of syntax thrown out from the middle of its parent, once, on mount. */
export const Burst = () => (
  <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 z-20 motion-reduce:hidden">
    {GLYPHS.map((glyph, i) => {
      const angle = (i / GLYPHS.length) * Math.PI * 2;
      const reach = 70 + (i % 3) * 26;
      return (
        <motion.span
          key={glyph}
          className="absolute whitespace-nowrap font-mono text-sm font-bold text-success"
          initial={{ x: '-50%', y: '-50%', opacity: 1, scale: 0.4 }}
          animate={{
            x: `calc(-50% + ${Math.cos(angle) * reach * 1.5}px)`,
            y: `calc(-50% + ${Math.sin(angle) * reach}px)`,
            opacity: 0,
            scale: 1.1,
            rotate: (i % 2 ? 1 : -1) * 50,
          }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1], opacity: { duration: 0.85, ease: 'easeIn' } }}
        >
          {glyph}
        </motion.span>
      );
    })}
  </span>
);
