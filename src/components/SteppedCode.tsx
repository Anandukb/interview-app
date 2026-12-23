import { useId, useMemo } from 'react';
import { motion } from 'framer-motion';
import { highlightLines } from '../lib/highlight';
import { cn } from '../lib/cn';
import { CodeLine } from './CodeLine';

/** Code with a bar that slides to the line being run. */
export const SteppedCode = ({ code, line, className }: { code: string; line?: number; className?: string }) => {
  const id = useId();
  const lines = useMemo(() => highlightLines(code, 'js'), [code]);
  return (
    <pre tabIndex={0} className={cn('code-block !px-0', className)}>
      <code className="block w-max min-w-full">
        {lines.map((segments, i) => (
          <span key={i} className="relative block px-3 sm:px-5">
            {i === line && (
              <motion.span
                layoutId={id}
                transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                className="absolute inset-0 border-l-2 border-brand bg-brand/15"
              />
            )}
            <span className="relative"><CodeLine segments={segments} /></span>
          </span>
        ))}
      </code>
    </pre>
  );
};
