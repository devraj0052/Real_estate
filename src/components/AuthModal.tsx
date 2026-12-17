import { useState } from 'react';
import { Lock, Mail, Shield, User as UserIcon, X } from 'lucide-react';
import { LocationSelector } from './LocationSelector';
import { NestivaLogo } from './NestivaLogo';
import type { AuthenticatedRole, CityItem, StateItem } from '../types/nestiva';

interface AuthModalProps {
  open: boolean;
  authLoading: boolean;
  authError: string | null;
  states: StateItem[];
  cities: CityItem[];
  onClose: () => void;
  onGoogleSignIn: (
    role: 'buyer' | 'seller' | 'agent',
    reraLicense?: string,
    city?: string,
    state?: string,
  ) => Promise<void> | void;
  onEmailAuth: (payload: {
    mode: 'signin' | 'signup';
    email: string;
    password: string;
    displayName?: string;
    role: 'buyer' | 'seller' | 'agent';
    reraLicense?: string;
    city?: string;
    state?: string;
  }) => Promise<void> | void;
  onEnterDemoRole: (role: AuthenticatedRole) => void;
}

export function AuthModal({
  open,
  authLoading,
  authError,
  states,
  cities,
  onClose,
  onGoogleSignIn,
  onEmailAuth,
  onEnterDemoRole,
}: AuthModalProps) {
  const [authMode, setAuthMode] = useState<'google' | 'email_signin' | 'email_signup'>('google');
  const [selectedRole, setSelectedRole] = useState<'buyer' | 'seller' | 'agent'>('buyer');
  const [stateName, setStateName] = useState('Gujarat');
  const [city, setCity] = useState('Ahmedabad');
  const [reraLicense, setReraLicense] = useState('');

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  if (!open) return null;

  const displayedError = localError || authError;

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authLoading) return;
    if (authMode === 'email_signup' && displayName.trim().length < 2) {
      setLocalError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }
    setLocalError(null);
    await onEmailAuth({
      mode: authMode === 'email_signup' ? 'signup' : 'signin',
      email: email.trim(),
      password,
      displayName: displayName.trim() || undefined,
      role: selectedRole,
      reraLicense: reraLicense.trim() || undefined,
      city,
      state: stateName,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white text-[#111814] w-full max-w-lg rounded-2xl border border-black/10 overflow-hidden my-6">
        <div className="bg-[#14281D] text-white px-6 py-5 flex items-center justify-between gap-4">
          <NestivaLogo tone="light" size="sm" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="w-9 h-9 rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <h2 id="auth-modal-title" className="font-display text-2xl font-semibold">
              Sign in to NESTIVA
            </h2>
            <p className="text-sm text-[#525E57] mt-1">
              Access your saved residences, publish properties across India, or manage client
              inquiries.
            </p>
          </div>

          {/* Auth Method Toggle */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#EFECE6] rounded-lg">
            <button
              type="button"
              onClick={() => {
                setAuthMode('google');
                setLocalError(null);
              }}
              className={`py-2 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                authMode === 'google'
                  ? 'bg-[#14281D] text-white'
                  : 'text-[#525E57] hover:text-[#111814]'
              }`}
            >
              Google
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('email_signin');
                setLocalError(null);
              }}
              className={`py-2 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                authMode === 'email_signin'
                  ? 'bg-[#14281D] text-white'
                  : 'text-[#525E57] hover:text-[#111814]'
              }`}
            >
              Email Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('email_signup');
                setLocalError(null);
              }}
              className={`py-2 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                authMode === 'email_signup'
                  ? 'bg-[#14281D] text-white'
                  : 'text-[#525E57] hover:text-[#111814]'
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Role & Primary Location (shown for Google & Create Account) */}
          {authMode !== 'email_signin' && (
            <div className="space-y-4">
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#525E57] mb-2">
                  Select Account Role
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'buyer', label: 'Buyer' },
                      { id: 'seller', label: 'Seller' },
                      { id: 'agent', label: 'Agent' },
                    ] as const
                  ).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setSelectedRole(r.id)}
                      className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        selectedRole === r.id
                          ? 'bg-[#14281D] text-white border-[#14281D]'
                          : 'bg-[#F8F7F4] text-[#111814] border-black/10 hover:bg-[#EFECE6]'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              <LocationSelector
                states={states}
                cities={cities}
                stateValue={stateName}
                cityValue={city}
                allowAllIndia={false}
                allowCustomEntry={false}
                idPrefix="auth"
                onChange={({ state, city: nextCity }) => {
                  setStateName(state);
                  setCity(nextCity || 'Ahmedabad');
                }}
              />

              {selectedRole === 'agent' && (
                <div>
                  <label htmlFor="auth-rera" className="block text-xs font-medium mb-1">
                    RERA Agent ID
                  </label>
                  <input
                    id="auth-rera"
                    type="text"
                    value={reraLicense}
                    onChange={(e) => setReraLicense(e.target.value)}
                    placeholder="AG/GJ/AHMEDABAD/..."
                    className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono"
                  />
                </div>
              )}
            </div>
          )}

          {displayedError && (
            <p role="alert" className="text-xs font-medium text-[#DC2626] bg-red-50 p-3 rounded-lg">
              {displayedError}
            </p>
          )}

          {authMode === 'google' ? (
            <button
              type="button"
              disabled={authLoading}
              onClick={() => onGoogleSignIn(selectedRole, reraLicense, city, stateName)}
              className="w-full h-11 rounded-lg bg-[#B5CE4B] hover:bg-[#A3BE37] disabled:opacity-60 text-[#111E16] text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>
                {authLoading ? 'Signing in with Google...' : 'Continue with Google Sign-In'}
              </span>
            </button>
          ) : (
            <form onSubmit={handleEmailSubmit} className="space-y-3">
              {authMode === 'email_signup' && (
                <div>
                  <label htmlFor="auth-fullname" className="block text-xs font-medium mb-1">
                    Full Name
                  </label>
                  <div className="relative flex items-center">
                    <UserIcon
                      className="w-4 h-4 text-[#525E57] absolute left-3 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-fullname"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Aarav Patel"
                      className="w-full h-10 pl-9 pr-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium mb-1">
                  Email Address
                </label>
                <div className="relative flex items-center">
                  <Mail
                    className="w-4 h-4 text-[#525E57] absolute left-3 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full h-10 pl-9 pr-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium mb-1">
                  Password
                </label>
                <div className="relative flex items-center">
                  <Lock
                    className="w-4 h-4 text-[#525E57] absolute left-3 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full h-10 pl-9 pr-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full h-11 rounded-lg bg-[#B5CE4B] hover:bg-[#A3BE37] disabled:opacity-60 text-[#111E16] text-sm font-semibold transition-colors cursor-pointer"
              >
                {authLoading
                  ? 'Please wait...'
                  : authMode === 'email_signup'
                    ? 'Create NESTIVA Account'
                    : 'Sign In with Email'}
              </button>
            </form>
          )}

          {/* Role Preview Workspace Switcher for Sandbox Evaluation */}
          <div className="pt-4 border-t border-black/10">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#14281D] mb-2">
              <Shield className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Preview Role Workspaces (Demo Sandbox)</span>
            </div>
            <p className="text-xs text-[#525E57] mb-3">
              Inspect any NESTIVA dashboard immediately in local sandbox mode, or sign in above for
              live cloud persistence.
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'buyer', label: 'Buyer' },
                  { id: 'seller', label: 'Seller' },
                  { id: 'agent', label: 'Agent' },
                  { id: 'admin', label: 'Admin' },
                  { id: 'super_admin', label: 'Super Admin' },
                ] as const
              ).map((role) => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => onEnterDemoRole(role.id)}
                  className="px-3 py-1.5 rounded-lg border border-black/15 bg-[#F8F7F4] hover:bg-[#EFECE6] text-xs font-medium text-[#111814] cursor-pointer"
                >
                  {role.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
