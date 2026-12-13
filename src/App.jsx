import { MotionConfig } from 'framer-motion';
import { BrowserRouter } from 'react-router-dom';
import { LoyaltyProvider } from './context/LoyaltyContext';
import { AppRoutes } from './routes';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <LoyaltyProvider>
          <AppRoutes />
        </LoyaltyProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
