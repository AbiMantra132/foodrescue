import { useEffect, useReducer } from 'react';
import { AppRoutes } from './routes/index';

export function App() {
  const [, refreshSession] = useReducer((revision: number) => revision + 1, 0);
  useEffect(() => {
    window.addEventListener('foodrescue:session-ended', refreshSession);
    window.addEventListener('storage', refreshSession);
    return () => {
      window.removeEventListener('foodrescue:session-ended', refreshSession);
      window.removeEventListener('storage', refreshSession);
    };
  }, []);

  return <AppRoutes />;
}
