import React, { createContext, useContext, useState, useEffect } from 'react';
import type { Profile } from '../types/types';
import { dataService } from '../services/dataService';

interface AuthContextType {
  user: Profile | null;
  loading: boolean;
  loginAsMock: (profileId: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, username: string, fullName: string, details?: Partial<Profile>) => Promise<void>;
  logout: () => void;
  updateUserProfile: (profile: Profile) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadUser() {
      try {
        const currentUser = await dataService.getCurrentUser();
        setUser(currentUser);
      } catch (err) {
        console.error('Error loading current user:', err);
      } finally {
        setLoading(false);
      }
    }
    loadUser();
  }, []);

  const loginAsMock = async (profileId: string) => {
    setLoading(true);
    try {
      const selected = await dataService.loginMockUser(profileId);
      setUser(selected);
    } catch (err) {
      console.error('Error logging in mock user:', err);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const response = await dataService.login(email, password);
      setUser(response.user);
    } catch (err) {
      console.error('Error logging in user:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const register = async (email: string, password: string, username: string, fullName: string, details?: Partial<Profile>) => {
    setLoading(true);
    try {
      const response = await dataService.register(email, password, username, fullName, details);
      setUser(response.user);
    } catch (err) {
      console.error('Error registering user:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    dataService.logout();
    setUser(null);
  };

  const updateUserProfile = async (profile: Profile) => {
    try {
      const updated = await dataService.updateProfile(profile);
      setUser(updated);
    } catch (err) {
      console.error('Error updating user profile:', err);
      throw err;
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, loginAsMock, login, register, logout, updateUserProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
export default AuthContext;
