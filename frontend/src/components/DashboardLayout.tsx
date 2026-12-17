import React, { useState } from 'react';
import { LogOut, Home, Menu, X, ShieldAlert, RefreshCw } from 'lucide-react';
import { BrandLogo } from './BrandLogo.tsx';
import type { User } from '../types/index.ts';

export interface SidebarItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  count?: number;
}

interface DashboardLayoutProps {
  user: User;
  roleTitle: string;
  items: SidebarItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  onGoHome: () => void;
  onLogout: () => void;
  onRefreshUser?: () => void;
  children: React.ReactNode;
}

export function DashboardLayout({
  user,
  roleTitle,
  items,
  activeTab,
  onSelectTab,
  onGoHome,
  onLogout,
  onRefreshUser,
  children,
}: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentTabLabel = items.find((i) => i.id === activeTab)?.label || roleTitle;

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#DCE5DE]">
        <BrandLogo onClick={onGoHome} size="sm" />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 text-[#4B5D51] hover:text-[#111C15]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-4 py-4 border-b border-[#DCE5DE] bg-[#F8FAF8]">
        <p className="text-xs font-medium text-[#15803D]">{roleTitle}</p>
        <p className="text-sm font-semibold text-[#111C15] truncate mt-0.5">{user.name}</p>
        <p className="text-xs text-[#64756A] truncate">
          {user.organisationName ? `${user.organisationName} · ` : ''}
          {user.city}
        </p>
        <p className="text-xs mt-1.5 font-medium">
          {user.verified || user.role === 'admin' ? (
            <span className="text-[#15803D]">Verified Account</span>
          ) : (
            <span className="text-[#B45309]">Pending Admin Verification</span>
          )}
        </p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors text-left ${
                active
                  ? 'bg-[#15803D] text-white'
                  : 'text-[#37473D] hover:bg-[#F2F6F2] hover:text-[#111C15]'
              }`}
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && item.count > 0 && (
                <span
                  className={`font-mono text-xs tabular-nums shrink-0 ${
                    active ? 'text-white/90' : 'text-[#4B5D51]'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#DCE5DE] space-y-1">
        <button
          type="button"
          onClick={onGoHome}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#4B5D51] hover:text-[#111C15] hover:bg-[#F2F6F2] rounded-lg transition-colors"
        >
          <Home className="w-4 h-4 shrink-0" />
          <span>Public Homepage &amp; Impact</span>
        </button>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAF8] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 bg-white border-r border-[#DCE5DE] shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-xl z-10">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-[#DCE5DE] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-1 text-[#111C15] rounded-lg hover:bg-[#F2F6F2]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#64756A] hidden sm:inline whitespace-nowrap">{roleTitle}</span>
              <span className="text-[#94A3B8] hidden sm:inline">/</span>
              <h1 className="font-display font-bold text-[#111C15] truncate">
                {currentTabLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline text-xs font-mono text-[#64756A] whitespace-nowrap">
              {user.email}
            </span>
            <button
              type="button"
              onClick={onLogout}
              className="px-3 py-1.5 text-xs font-medium text-[#111C15] border border-[#DCE5DE] hover:bg-[#F2F6F2] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Sign Out
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {!user.verified && user.role !== 'admin' && (
            <div
              role="alert"
              className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5 text-sm text-[#92400E]">
                <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Account Pending Administrator Verification</p>
                  <p className="text-xs mt-0.5">
                    You can explore the dashboard and submit feedback, but operational actions
                    (creating donations, reserving food, inspecting, accepting deliveries, and
                    sponsoring meals) remain disabled until an Administrator approves your account.
                  </p>
                </div>
              </div>
              {onRefreshUser && (
                <button
                  type="button"
                  onClick={onRefreshUser}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#92400E] bg-white border border-[#F59E0B]/40 rounded-md hover:bg-[#FEF3C7] whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Check Approval</span>
                </button>
              )}
            </div>
          )}

          {children}
        </main>

        <footer className="px-6 py-4 border-t border-[#DCE5DE] bg-white text-xs text-[#64756A] flex flex-wrap items-center justify-between gap-2">
          <span>
            FoodBridge Simulated Demo (localStorage) · Academic Prototype — Not a certified food
            safety, authentication, or payment system.
          </span>
          <span className="font-mono">Role: {user.role.toUpperCase()}</span>
        </footer>
      </div>
    </div>
  );
}
