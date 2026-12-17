import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { DonorDashboard } from './pages/DonorDashboard.tsx';
import { NgoDashboard } from './pages/NgoDashboard.tsx';
import { VolunteerDashboard } from './pages/VolunteerDashboard.tsx';
import { AdminDashboard } from './pages/AdminDashboard.tsx';
import { apiRequest } from './api/client.ts';
import type { ImpactStats } from './types/index.ts';

type ViewState = 'home' | 'login' | 'register' | 'dashboard';

function FoodBridgeRouter() {
  const { user, token, logout, refreshUser } = useAuth();
  const [view, setView] = useState<ViewState>('home');
  const [impact, setImpact] = useState<ImpactStats | null>(null);
  const [impactLoading, setImpactLoading] = useState(true);

  const loadImpact = useCallback(async () => {
    setImpactLoading(true);
    try {
      const res = await apiRequest<{ impact: ImpactStats }>('/api/impact');
      setImpact(res.impact);
    } catch {
      // Keep previous impact state on transient failure
    } finally {
      setImpactLoading(false);
    }
  }, []);

  useEffect(() => {
    loadImpact();
  }, [loadImpact]);

  const handleLogout = () => {
    logout();
    setView('home');
    loadImpact();
  };

  if (view === 'login' || view === 'register') {
    return (
      <AuthPage
        initialMode={view}
        onBackHome={() => setView('home')}
        onSuccess={() => {
          setView('dashboard');
          loadImpact();
        }}
      />
    );
  }

  if (view === 'dashboard' && user && token) {
    if (user.role === 'donor') {
      return (
        <DonorDashboard
          user={user}
          token={token}
          onGoHome={() => {
            loadImpact();
            setView('home');
          }}
          onLogout={handleLogout}
          onRefreshUser={refreshUser}
          onImpactChanged={loadImpact}
        />
      );
    }

    if (user.role === 'ngo') {
      return (
        <NgoDashboard
          user={user}
          token={token}
          onGoHome={() => {
            loadImpact();
            setView('home');
          }}
          onLogout={handleLogout}
          onRefreshUser={refreshUser}
          onImpactChanged={loadImpact}
        />
      );
    }

    if (user.role === 'volunteer') {
      return (
        <VolunteerDashboard
          user={user}
          token={token}
          onGoHome={() => {
            loadImpact();
            setView('home');
          }}
          onLogout={handleLogout}
          onRefreshUser={refreshUser}
          onImpactChanged={loadImpact}
        />
      );
    }

    if (user.role === 'admin') {
      return (
        <AdminDashboard
          user={user}
          token={token}
          onGoHome={() => {
            loadImpact();
            setView('home');
          }}
          onLogout={handleLogout}
          onImpactChanged={loadImpact}
        />
      );
    }
  }

  return (
    <LandingPage
      impact={impact}
      impactLoading={impactLoading}
      onRefreshImpact={loadImpact}
      user={user}
      onNavigateAuth={(mode) => setView(mode)}
      onGoDashboard={() => setView('dashboard')}
    />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <FoodBridgeRouter />
    </AuthProvider>
  );
}
