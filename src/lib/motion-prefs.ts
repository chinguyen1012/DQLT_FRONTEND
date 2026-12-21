import { useEffect, useState } from 'react';

export type MotionBudget = {
  reduce: boolean;
  low: boolean;
  pointerFine: boolean;
};

const DEFAULT: MotionBudget = { reduce: false, low: false, pointerFine: true };

export function useMotionBudget(): MotionBudget {
  const [budget, setBudget] = useState<MotionBudget>(DEFAULT);

  useEffect(() => {
    const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointerMq = window.matchMedia('(pointer: fine)');
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };

    const read = () => {
      const cores = nav.hardwareConcurrency || 8;
      const memory = nav.deviceMemory || 8;
      const saveData = Boolean(nav.connection?.saveData);
      setBudget({
        reduce: reduceMq.matches,
        low: saveData || cores <= 2 || memory <= 2,
        pointerFine: pointerMq.matches,
      });
    };

    read();
    reduceMq.addEventListener('change', read);
    pointerMq.addEventListener('change', read);
    return () => {
      reduceMq.removeEventListener('change', read);
      pointerMq.removeEventListener('change', read);
    };
  }, []);

  return budget;
}

export function canAnimate(budget: MotionBudget) {
  return !budget.reduce && !budget.low;
}
