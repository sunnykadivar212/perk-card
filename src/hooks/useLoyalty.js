import { useContext } from 'react';
import { LoyaltyContext } from '../context/contextObj';

export function useLoyalty() {
  const ctx = useContext(LoyaltyContext);
  if (!ctx) {
    throw new Error('useLoyalty must be used inside a LoyaltyProvider');
  }
  return ctx;
}
