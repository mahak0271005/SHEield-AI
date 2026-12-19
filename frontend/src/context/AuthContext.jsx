import { createContext, useContext, useEffect, useState } from 'react';
import { authService } from '../features/auth/services/authService';

const AuthContext = createContext(null);

/**
 * Provides shared authentication state across the app.
 *
 * Session persistence relies on Spring Boot HttpOnly cookies (when connected),
 * rather than storing tokens or passwords in localStorage/sessionStorage.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadSession() {
      try {
        const currentUser = await authService.getCurrentUser();
        if (isMounted) {
          setUser(currentUser);
        }
      } finally {
        if (isMounted) {
          setIsCheckingAuth(false);
        }
      }
    }

    loadSession();
    return () => {
      isMounted = false;
    };
  }, []);

  async function login(credentials) {
    const result = await authService.login(credentials);
    const authenticatedUser = result?.user || result;
    if (!authenticatedUser) {
      throw new Error('Authentication did not return a valid user session.');
    }
    setUser(authenticatedUser);
    setNeedsOnboarding(false);
    return result;
  }

  async function register(payload) {
    const result = await authService.register(payload);
    const createdUser = result?.user || (result?.email || result?.id ? result : null);
    if (createdUser) {
      setUser(createdUser);
      setNeedsOnboarding(true);
    }
    return { ...result, authenticated: Boolean(createdUser) };
  }

  function completeOnboarding() {
    setNeedsOnboarding(false);
  }

  function updateUser(updatedUser) {
    if (updatedUser) {
      setUser((prev) => ({ ...(prev || {}), ...updatedUser }));
    }
  }

  async function logout() {
    await authService.logout();
    setUser(null);
    setNeedsOnboarding(false);
  }

  const value = {
    user,
    isAuthenticated: Boolean(user),
    needsOnboarding,
    isCheckingAuth,
    login,
    register,
    completeOnboarding,
    updateUser,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return context;
}
