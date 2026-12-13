import { useEffect, useState } from 'react';

function computeDaysLeft(targetDateStr) {
  if (!targetDateStr) return 0;
  const target = new Date(`${targetDateStr}T23:59:59`).getTime();
  const diff = target - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export function useCountdown(targetDateStr) {
  const [daysLeft, setDaysLeft] = useState(() => computeDaysLeft(targetDateStr));

  useEffect(() => {
    const id = window.setInterval(() => {
      setDaysLeft(computeDaysLeft(targetDateStr));
    }, 60000);
    return () => window.clearInterval(id);
  }, [targetDateStr]);

  return daysLeft;
}
