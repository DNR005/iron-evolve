import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI, profileAPI } from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [onboardingCompleted, setOnboardingCompleted] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(1);

  const fetchCurrentUser = async () => {
    const token = localStorage.getItem('forge_access_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await authAPI.getMe();
      setUser(res.data);
      setOnboardingCompleted(res.data.onboarding_completed || false);
      setOnboardingStep(res.data.current_step || 1);
    } catch (err) {
      console.error('Failed to load user:', err);
      localStorage.removeItem('forge_access_token');
      localStorage.removeItem('forge_refresh_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  const login = async (username, password) => {
    const res = await authAPI.login({ username, password });
    localStorage.setItem('forge_access_token', res.data.access);
    localStorage.setItem('forge_refresh_token', res.data.refresh);
    setUser(res.data.user);
    setOnboardingCompleted(res.data.onboarding_completed || false);
    setOnboardingStep(res.data.current_step || 1);
    return res.data;
  };

  const register = async (userData) => {
    const res = await authAPI.register(userData);
    localStorage.setItem('forge_access_token', res.data.access);
    localStorage.setItem('forge_refresh_token', res.data.refresh);
    setUser(res.data.user);
    setOnboardingCompleted(res.data.onboarding_completed || false);
    setOnboardingStep(res.data.current_step || 1);
    return res.data;
  };

  const logout = async () => {
    const refresh = localStorage.getItem('forge_refresh_token');
    try {
      if (refresh) await authAPI.logout(refresh);
    } catch (e) {
      // ignore
    }
    localStorage.removeItem('forge_access_token');
    localStorage.removeItem('forge_refresh_token');
    setUser(null);
    setOnboardingCompleted(false);
    setOnboardingStep(1);
  };

  const updateOnboardingStatus = async (step, completed) => {
    try {
      const res = await profileAPI.updateOnboardingStatus({ step, completed });
      setOnboardingStep(res.data.current_step);
      setOnboardingCompleted(res.data.completed);
    } catch (err) {
      console.error('Error updating onboarding status:', err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        onboardingCompleted,
        onboardingStep,
        login,
        register,
        logout,
        updateOnboardingStatus,
        refreshUser: fetchCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
