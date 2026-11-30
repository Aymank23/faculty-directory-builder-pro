import { act, render, screen, cleanup } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { AuthContext, useAuth as sharedUseAuth } from '@/contexts/authState';

vi.mock('@/lib/supabase', () => ({
  supabase: { auth: {
    getSession: vi.fn(async () => ({ data: { session: null } })),
    onAuthStateChange: vi.fn(() => ({ data: { sub: undefined, subscription: { unsubscribe: vi.fn() } } })),
  } },
}));

afterEach(cleanup);

it('provider and existing hook exports share the stable auth context', async () => {
  expect(useAuth).toBe(sharedUseAuth);
  const Consumer = () => {
    const auth = useAuth();
    return <span>{auth.loading ? 'pending' : auth.user ? 'signed in' : 'signed out'}</span>;
  };
  await act(async () => { render(<AuthProvider><Consumer /></AuthProvider>); });
  expect(screen.getByText('signed out')).toBeInTheDocument();
});

it('the shared hook reads the same provider used by refreshed consumers', () => {
  const value = { user: null, loading: false, login: vi.fn(), logout: vi.fn() };
  let observed: unknown;
  const Consumer = () => { observed = useAuth(); return null; };
  render(<AuthContext.Provider value={value}><Consumer /></AuthContext.Provider>);
  expect(observed).toBe(value);
});