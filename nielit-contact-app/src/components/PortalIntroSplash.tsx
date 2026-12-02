import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { NielitLogo } from './NielitLogo';

interface PortalIntroSplashProps {
  onComplete: () => void;
}

const TITLE = 'NIELIT Contact';

export function PortalIntroSplash({ onComplete }: PortalIntroSplashProps) {
  const [typedCount, setTypedCount] = useState(1);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setTypedCount(TITLE.length);
      const fastDone = window.setTimeout(onComplete, 450);
      return () => window.clearTimeout(fastDone);
    }

    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / 660);
      const count = Math.max(1, Math.floor(ratio * TITLE.length));
      setTypedCount(count);
      if (ratio < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);

    const exitTimer = window.setTimeout(() => setExiting(true), 1200);
    const doneTimer = window.setTimeout(onComplete, 1580);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1, scale: 1 }}
      animate={exiting ? { opacity: 0, scale: 1.03 } : { opacity: 1, scale: 1 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-br from-[#12344E] to-[#176A75] px-6 text-white select-none"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.76 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="relative flex items-center justify-center"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1.08 }}
          transition={{ duration: 0.85, ease: 'easeOut' }}
          className="absolute h-36 w-36 rounded-full border border-white/20 bg-white/10"
        />
        <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-white p-3 shadow-xl shadow-black/20">
          <NielitLogo size={54} bare />
        </div>
      </motion.div>

      <h1 className="mt-7 min-h-[2.25rem] text-center font-display text-3xl font-extrabold tracking-wide text-white">
        {TITLE.slice(0, typedCount)}
      </h1>

      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.52, duration: 0.36, ease: 'easeOut' }}
        className="mt-2 text-sm font-semibold tracking-[0.18em] text-[#DDEBEA] uppercase"
      >
        NIELIT Gorakhpur
      </motion.p>
    </motion.div>
  );
}
