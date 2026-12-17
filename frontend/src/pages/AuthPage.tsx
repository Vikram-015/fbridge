import React, { useState } from 'react';
import { ArrowLeft, Loader2, RotateCcw } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo.tsx';
import { FeedbackBanner } from '../components/StatusText.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import type { UserRole } from '../types/index.ts';

interface AuthPageProps {
  initialMode: 'login' | 'register';
  onBackHome: () => void;
  onSuccess: () => void;
}

const DEMO_ACCOUNTS = [
  { label: 'Verified Donor', email: 'donor@example.com', role: 'Donor', note: 'Green Leaf Kitchen' },
  { label: 'Verified NGO (Kitchen)', email: 'ngo@example.com', role: 'NGO', note: 'Seva Senior Care' },
  { label: 'Verified Volunteer', email: 'volunteer@example.com', role: 'Volunteer', note: 'Demo Volunteer' },
  { label: 'Administrator', email: 'admin@example.com', role: 'Admin', note: 'Platform Oversight' },
  { label: 'NGO (No Kitchen)', email: 'carekitchen@example.com', role: 'NGO', note: 'Tests raw cooking rule' },
  { label: 'Unverified Donor', email: 'newdonor@example.com', role: 'Donor', note: 'Tests verification guard' },
];

export function AuthPage({ initialMode, onBackHome, onSuccess }: AuthPageProps) {
  const { login, register, resetDemoData } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const handleResetDemo = () => {
    resetDemoData();
    setError('');
    setSuccessMsg('Simulated localStorage database reset to initial fictional demo records.');
  };

  // Register fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [role, setRole] = useState<Exclude<UserRole, 'admin'>>('donor');
  const [organisationName, setOrganisationName] = useState('');
  const [address, setAddress] = useState('');
  const [hasCookingFacilities, setHasCookingFacilities] = useState(true);
  const [kitchenDetails, setKitchenDetails] = useState('');
  const [dietary, setDietary] = useState({
    lowSalt: false,
    lowOil: false,
    lowSpice: false,
    softFood: false,
    vegetarianOnly: true,
    restrictedAllergens: '',
    foodPreferences: '',
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      await login(loginEmail, loginPassword);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        name,
        email,
        password,
        city,
        role,
        organisationName,
        address,
      };
      if (role === 'ngo') {
        payload.kitchen = {
          hasCookingFacilities,
          details: kitchenDetails,
        };
        payload.dietary = {
          lowSalt: dietary.lowSalt,
          lowOil: dietary.lowOil,
          lowSpice: dietary.lowSpice,
          softFood: dietary.softFood,
          vegetarianOnly: dietary.vegetarianOnly,
          restrictedAllergens: dietary.restrictedAllergens
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          foodPreferences: dietary.foodPreferences,
        };
      }
      const res = await register(payload);
      setSuccessMsg(res.message);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = (demoEmail: string) => {
    setMode('login');
    setLoginEmail(demoEmail);
    setLoginPassword('FoodBridge@2026');
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#F8FAF8] flex flex-col">
      <header className="bg-white border-b border-[#DCE5DE]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <BrandLogo onClick={onBackHome} />
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4B5D51] hover:text-[#111C15] whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Form Column */}
          <div className="lg:col-span-7 bg-white border border-[#DCE5DE] rounded-xl p-6 sm:p-8">
            <div className="flex items-center gap-1 p-1 bg-[#F2F6F2] rounded-lg mb-6 w-fit">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-white text-[#111C15] shadow-xs'
                    : 'text-[#4B5D51] hover:text-[#111C15]'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-white text-[#111C15] shadow-xs'
                    : 'text-[#4B5D51] hover:text-[#111C15]'
                }`}
              >
                Register Account
              </button>
            </div>

            {error && (
              <div className="mb-5">
                <FeedbackBanner type="error" message={error} onDismiss={() => setError('')} />
              </div>
            )}
            {successMsg && (
              <div className="mb-5">
                <FeedbackBanner type="success" message={successMsg} />
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <h1 className="text-2xl font-bold text-[#111C15]">
                    Simulated Demo Sign In
                  </h1>
                  <p className="text-sm text-[#4B5D51] mt-1">
                    Authentication and user sessions are simulated locally in your browser via
                    localStorage for this static GitHub Pages demonstration.
                  </p>
                </div>

                <div>
                  <label htmlFor="login-email" className="block text-xs font-medium text-[#111C15] mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="donor@example.com"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                  />
                </div>

                <div>
                  <label htmlFor="login-password" className="block text-xs font-medium text-[#111C15] mb-1.5">
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 rounded-lg transition-colors"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <h1 className="text-2xl font-bold text-[#111C15]">Create a FoodBridge Account</h1>
                  <p className="text-sm text-[#4B5D51] mt-1">
                    New accounts require Administrator verification before performing donation,
                    reservation, inspection, or delivery operations. Public Administrator
                    registration is disabled.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="reg-role" className="block text-xs font-medium text-[#111C15] mb-1.5">
                      Account Role
                    </label>
                    <select
                      id="reg-role"
                      value={role}
                      onChange={(e) => setRole(e.target.value as Exclude<UserRole, 'admin'>)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    >
                      <option value="donor">Donor (Restaurant / Hotel / Supermarket / Caterer)</option>
                      <option value="ngo">NGO (Community Kitchen / Old-Age Home / Shelter)</option>
                      <option value="volunteer">Volunteer (Delivery Coordinator)</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="reg-city" className="block text-xs font-medium text-[#111C15] mb-1.5">
                      City
                    </label>
                    <input
                      id="reg-city"
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Bengaluru"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="reg-name" className="block text-xs font-medium text-[#111C15] mb-1.5">
                      Full Name / Contact Person
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      minLength={2}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Meera Krishnan"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-email" className="block text-xs font-medium text-[#111C15] mb-1.5">
                      Email Address
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="reg-password" className="block text-xs font-medium text-[#111C15] mb-1.5">
                      Password (min 6 characters)
                    </label>
                    <input
                      id="reg-password"
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a secure password"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-address" className="block text-xs font-medium text-[#111C15] mb-1.5">
                      Street Address (Optional)
                    </label>
                    <input
                      id="reg-address"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="e.g., 18 Jayanagar 3rd Block"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    />
                  </div>
                </div>

                {/* Additional NGO-specific fields */}
                {role === 'ngo' && (
                  <div className="pt-4 mt-2 border-t border-[#DCE5DE] space-y-4">
                    <div>
                      <h2 className="text-sm font-semibold text-[#111C15]">
                        NGO Facility &amp; Beneficiary Dietary Profile
                      </h2>
                      <p className="text-xs text-[#4B5D51] mt-0.5">
                        Used by the rule-based dietary matcher to screen city donations.
                      </p>
                    </div>

                    <div>
                      <label htmlFor="reg-org" className="block text-xs font-medium text-[#111C15] mb-1.5">
                        Organisation Name *
                      </label>
                      <input
                        id="reg-org"
                        type="text"
                        required
                        value={organisationName}
                        onChange={(e) => setOrganisationName(e.target.value)}
                        placeholder="e.g., Seva Senior Care & Community Kitchen"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                      />
                    </div>

                    <div className="p-4 bg-[#F8FAF8] border border-[#DCE5DE] rounded-lg space-y-3">
                      <label className="flex items-start gap-2.5 text-sm text-[#111C15] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={hasCookingFacilities}
                          onChange={(e) => setHasCookingFacilities(e.target.checked)}
                          className="mt-0.5 accent-[#15803D]"
                        />
                        <span>
                          <strong className="font-semibold">Cooking facilities available</strong>
                          <span className="block text-xs text-[#4B5D51]">
                            Required to reserve raw food ingredients that need kitchen preparation.
                          </span>
                        </span>
                      </label>

                      <input
                        type="text"
                        value={kitchenDetails}
                        onChange={(e) => setKitchenDetails(e.target.value)}
                        placeholder="Kitchen details (e.g., Commercial steam cookers, refrigeration, or distribution-only)"
                        className="w-full px-3 py-2 text-xs bg-white border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                      />
                    </div>

                    <div>
                      <span className="block text-xs font-medium text-[#111C15] mb-2">
                        Beneficiary Dietary Requirements
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {(
                          [
                            ['lowSalt', 'Low Salt'],
                            ['lowOil', 'Low Oil'],
                            ['lowSpice', 'Low Spice'],
                            ['softFood', 'Soft Food'],
                            ['vegetarianOnly', 'Vegetarian Only'],
                          ] as const
                        ).map(([key, label]) => (
                          <label
                            key={key}
                            className="flex items-center gap-2 px-3 py-2 bg-[#F8FAF8] border border-[#DCE5DE] rounded-lg text-xs font-medium text-[#111C15] cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={dietary[key]}
                              onChange={(e) =>
                                setDietary({ ...dietary, [key]: e.target.checked })
                              }
                              className="accent-[#15803D]"
                            />
                            <span>{label}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="reg-allergens" className="block text-xs font-medium text-[#111C15] mb-1.5">
                        Restricted Allergens (comma-separated)
                      </label>
                      <input
                        id="reg-allergens"
                        type="text"
                        value={dietary.restrictedAllergens}
                        onChange={(e) =>
                          setDietary({ ...dietary, restrictedAllergens: e.target.value })
                        }
                        placeholder="e.g., Peanuts, Shellfish, Tree Nuts"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                      />
                    </div>

                    <div>
                      <label htmlFor="reg-prefs" className="block text-xs font-medium text-[#111C15] mb-1.5">
                        Food Preferences &amp; Beneficiary Notes
                      </label>
                      <textarea
                        id="reg-prefs"
                        rows={2}
                        value={dietary.foodPreferences}
                        onChange={(e) =>
                          setDietary({ ...dietary, foodPreferences: e.target.value })
                        }
                        placeholder="e.g., Mild vegetarian meals and seasonal vegetables for 50 elderly residents"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE5DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 rounded-lg transition-colors"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{submitting ? 'Creating Account...' : 'Register Account'}</span>
                </button>
              </form>
            )}
          </div>

          {/* Demo Accounts Sidebar for Evaluation & Viva */}
          <div className="lg:col-span-5 bg-white border border-[#DCE5DE] rounded-xl p-6">
            <h2 className="text-base font-bold text-[#111C15]">
              Demo Accounts (Development &amp; Viva)
            </h2>
            <p className="text-xs text-[#4B5D51] mt-1 leading-relaxed">
              Click any fictional account below to pre-fill the login form. All seeded development
              accounts use the development demo password{' '}
              <span className="font-mono font-semibold text-[#111C15]">FoodBridge@2026</span>.
            </p>

            <div className="mt-4 divide-y divide-[#DCE5DE] border-y border-[#DCE5DE]">
              {DEMO_ACCOUNTS.map((acc) => (
                <div
                  key={acc.email}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#111C15] truncate">{acc.label}</p>
                    <p className="text-xs font-mono text-[#4B5D51] truncate">{acc.email}</p>
                    <p className="text-xs text-[#64756A]">{acc.note}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => fillDemoAccount(acc.email)}
                    className="px-3 py-1.5 text-xs font-medium text-[#15803D] bg-[#F0FDF4] hover:bg-[#DCFCE7] border border-[#BBF7D0] rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    Fill Login
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-4 border-t border-[#DCE5DE] space-y-3">
              <div className="text-xs text-[#64756A] leading-relaxed">
                <strong className="text-[#111C15]">Simulated Demo Mode:</strong> Authentication,
                inspections, QR codes, and database records are simulated client-side using{' '}
                <span className="font-mono">localStorage</span> and fictional data so every
                workflow runs directly on GitHub Pages.
              </div>
              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111C15] bg-[#F8FAF8] hover:bg-[#F2F6F2] border border-[#DCE5DE] rounded-md transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Demo Data</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
