'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { ShieldCheck, HelpCircle, Sparkles } from 'lucide-react';

export default function LoginPage() {
  const { login } = useAuth();
  const [phone, setPhone] = useState('');
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [selectedRole, setSelectedRole] = useState<'FARMER' | 'BUYER'>('FARMER');

  const handleRoleSelect = (role: 'FARMER' | 'BUYER') => {
    setSelectedRole(role);
    if (role === 'FARMER') {
      setPhone('9876543210');
    } else {
      setPhone('8765432100');
    }
  };

  const handleRequestOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length !== 10 || !/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }

    setSubmitting(true);
    // Simulate sending SMS OTP
    setTimeout(() => {
      setSubmitting(false);
      setOtpStep(true);
    }, 600);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanPhone = phone.replace(/\D/g, '');
    setSubmitting(true);
    try {
      const otpRes = await fetch('/api/auth/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: cleanPhone, otp: otpCode }),
      });
      const otpData = await otpRes.json();
      if (!otpRes.ok) {
        setSubmitting(false);
        setError(otpData.error || 'Invalid OTP code.');
        return;
      }
    } catch {
      setSubmitting(false);
      setError('Network error verifying OTP.');
      return;
    }

    const result = await login(cleanPhone);
    setSubmitting(false);

    if (!result.success) {
      setError(result.error || 'Failed to sign in.');
    }
  };

  return (
    <div className="min-h-screen bg-organic-canvas text-[#1C1A16] flex flex-col justify-between selection:bg-[#C9962C]/20 selection:text-[#C9962C] relative overflow-x-hidden">
      {/* Agrarian Farm Scene Background with Radial Vignette */}
      <div 
        className="fixed inset-0 pointer-events-none -z-20 bg-cover bg-center bg-no-repeat opacity-[0.16]"
        style={{ backgroundImage: `url('/images/hero-field.jpg')` }}
      />
      <div 
        className="fixed inset-0 pointer-events-none -z-10 bg-[radial-gradient(circle_at_center,transparent_30%,rgba(28,26,22,0.55)_100%)]" 
      />

      {/* Ambient background glows */}
      <div className="fixed top-1/4 left-1/4 w-[600px] h-[600px] bg-[#C9962C]/10 rounded-full blur-[120px] pointer-events-none -z-10" />
      <div className="fixed bottom-1/4 right-1/4 w-[650px] h-[650px] bg-[#34432B]/10 rounded-full blur-[130px] pointer-events-none -z-10" />

      {/* Top Navigation Bar: 🌾 AGRICONNECT | Marketplace | About */}
      <header className="px-6 lg:px-16 py-4 border-b border-[#6B6459]/15 bg-white/60 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="text-2xl group-hover:scale-110 transition-transform">🌾</span>
            <span className="font-serif text-xl font-bold tracking-tight text-[#1C1A16] group-hover:text-[#C9962C] transition-colors">
              AGRICONNECT
            </span>
          </Link>

          <nav className="flex items-center gap-6">
            <Link
              href="/buyer/browse"
              className="text-sm font-medium text-[#6B6459] hover:text-[#1C1A16] transition-colors"
            >
              Marketplace
            </Link>
            <Link
              href="/about"
              className="text-sm font-medium text-[#6B6459] hover:text-[#1C1A16] transition-colors"
            >
              About
            </Link>
            <Link
              href="/signup"
              className="text-xs font-mono uppercase tracking-wider bg-[#1C1A16] text-[#F6F1E7] hover:bg-[#C9962C] hover:text-[#1C1A16] px-4 py-2 rounded-full transition-all shadow-sm hidden sm:inline-block"
            >
              Sign Up
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Split Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 lg:px-16 py-10 lg:py-16 flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-16">
        {/* Left Column: Branding, Value Prop & Feature Badges */}
        <div className="w-full lg:w-1/2 flex flex-col justify-center">
          {/* Eyebrow badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#C9962C]/15 border border-[#C9962C]/30 text-[#8B5E3C] font-mono text-xs uppercase tracking-widest mb-6 w-fit shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-[#C9962C]" />
            <span>GROW. CONNECT. TRADE.</span>
          </div>

          {/* Bold Main Headline */}
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#1C1A16] leading-[1.12] mb-6">
            India&apos;s smarter <br />
            <span className="text-[#34432B]">agricultural marketplace</span>
          </h1>

          {/* Proposition text */}
          <div className="space-y-1 mb-8">
            <p className="font-mono text-base sm:text-lg font-bold uppercase tracking-wider text-[#C9962C]">
              Farmers → Buyers
            </p>
            <p className="text-lg sm:text-xl text-[#6B6459] font-sans font-light">
              Direct. Transparent. Smarter.
            </p>
          </div>

          {/* Interactive Role Buttons: [ I'm a Farmer ] [ I'm a Buyer ] */}
          <div className="flex flex-wrap items-center gap-3 mb-10">
            <button
              type="button"
              onClick={() => handleRoleSelect('FARMER')}
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer shadow-sm ${
                selectedRole === 'FARMER'
                  ? 'bg-[#34432B] text-white ring-2 ring-[#34432B]/40 scale-102'
                  : 'bg-white/80 text-[#1C1A16] hover:bg-white border border-[#6B6459]/20'
              }`}
            >
              <span className="text-base">🌾</span>
              <span>I&apos;m a Farmer</span>
            </button>
            <button
              type="button"
              onClick={() => handleRoleSelect('BUYER')}
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer shadow-sm ${
                selectedRole === 'BUYER'
                  ? 'bg-[#C9962C] text-[#1C1A16] ring-2 ring-[#C9962C]/40 scale-102'
                  : 'bg-white/80 text-[#1C1A16] hover:bg-white border border-[#6B6459]/20'
              }`}
            >
              <span className="text-base">🏢</span>
              <span>I&apos;m a Buyer</span>
            </button>
            <span className="text-xs font-mono text-[#6B6459]">
              {selectedRole === 'FARMER' ? '← Pre-filling Ramesh (Farmer)' : '← Pre-filling Golden Spoon (Buyer)'}
            </span>
          </div>

          {/* Bottom 3 Feature Badges from wireframe */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-8 border-t border-[#6B6459]/20">
            <div className="flex items-start gap-3 p-3 rounded-xl bg-white/40 border border-[#6B6459]/10">
              <span className="text-2xl">🌾</span>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#1C1A16]">Direct trade</h4>
                <p className="text-[11px] text-[#6B6459] mt-0.5">Zero middlemen & instant deals</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-white/40 border border-[#6B6459]/10">
              <span className="text-2xl">📈</span>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#1C1A16]">Fair prices</h4>
                <p className="text-[11px] text-[#6B6459] mt-0.5">District ML market intelligence</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-white/40 border border-[#6B6459]/10">
              <span className="text-2xl">🤖</span>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#1C1A16]">AI powered</h4>
                <p className="text-[11px] text-[#6B6459] mt-0.5">CropVision instant quality grading</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Sleek Auth Card */}
        <div className="w-full lg:w-[460px] flex-shrink-0">
          <div className="glass-card-dark text-[#F6F1E7] rounded-3xl p-8 sm:p-10 shadow-2xl relative overflow-hidden border border-white/10">
            {/* Top gold accent line */}
            <div className="absolute top-0 left-0 w-full h-[4px] bg-gradient-to-r from-[#C9962C] via-[#E2C37E] to-[#C9962C]" />

            <div className="mb-6">
              <h2 className="font-serif text-3xl font-bold tracking-tight text-[#F6F1E7]">
                Welcome back
              </h2>
              <p className="text-sm text-[#F6F1E7]/70 mt-2">
                Sign in with your phone number to access your account.
              </p>
            </div>

            {error && (
              <div className="mb-6 p-3.5 bg-[#8B5E3C]/30 border border-[#C9962C]/40 text-[#F6F1E7] text-xs rounded-xl flex items-center gap-2">
                <span className="text-sm">⚠️</span>
                <span>{error}</span>
              </div>
            )}

            {!otpStep ? (
              <form onSubmit={handleRequestOtp} className="space-y-5">
                <div>
                  <label htmlFor="phone" className="block text-xs font-mono uppercase tracking-wider text-[#F6F1E7]/80 mb-2 flex items-center gap-1.5">
                    <span>📱</span>
                    <span>Phone Number</span>
                  </label>
                  <div className="relative flex items-center">
                    <div className="absolute left-3.5 flex items-center gap-1.5 text-xs font-mono text-[#C9962C] border-r border-[#6B6459]/40 pr-2.5">
                      <span>🇮🇳</span>
                      <span>+91</span>
                    </div>
                    <input
                      id="phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="9876543210"
                      className="w-full pl-24 pr-4 py-3 bg-[#1C1A16] border border-[#6B6459]/50 rounded-xl text-sm font-mono text-[#F6F1E7] focus:outline-none focus:border-[#C9962C] transition-colors"
                    />
                  </div>
                </div>

                {/* Quick Demo Assist Pills */}
                <div className="pt-1">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-mono text-[#F6F1E7]/70 uppercase tracking-wider">
                      Quick Demo ↓
                    </span>
                    <span className="text-[10px] font-mono text-[#C9962C]">1-click fill</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRole('FARMER');
                        setPhone('9876543210');
                      }}
                      className="text-xs font-mono bg-white/10 hover:bg-[#34432B] text-[#F6F1E7] px-3 py-2 rounded-lg transition-colors cursor-pointer text-left border border-white/5 flex items-center justify-between"
                    >
                      <span>👨‍🌾 Ramesh</span>
                      <span className="text-[10px] text-[#C9962C]">Farmer</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRole('BUYER');
                        setPhone('8765432100');
                      }}
                      className="text-xs font-mono bg-white/10 hover:bg-[#C9962C] hover:text-[#1C1A16] text-[#F6F1E7] px-3 py-2 rounded-lg transition-colors cursor-pointer text-left border border-white/5 flex items-center justify-between"
                    >
                      <span>🏢 Golden Spoon</span>
                      <span className="text-[10px] opacity-75">Buyer</span>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#C9962C] hover:bg-[#E2C37E] text-[#1C1A16] py-3.5 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg hover:shadow-[#C9962C]/20"
                >
                  {submitting ? 'Sending OTP...' : 'Send OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-5">
                <div>
                  <label htmlFor="otp" className="block text-xs font-mono uppercase tracking-wider text-[#F6F1E7]/80 mb-2 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#C9962C]" />
                    <span>6-Digit Verification OTP</span>
                  </label>
                  <div className="relative">
                    <input
                      id="otp"
                      type="text"
                      required
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="123456"
                      className="w-full text-center tracking-[0.4em] py-3.5 bg-[#1C1A16] border border-[#6B6459]/50 rounded-xl text-lg font-mono text-[#F6F1E7] focus:outline-none focus:border-[#C9962C]"
                    />
                  </div>
                  <p className="text-[11px] text-[#C9962C] mt-2 flex items-center gap-1.5 justify-center font-mono">
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>Demo mode enabled: Enter code <strong>123456</strong></span>
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#C9962C] hover:bg-[#E2C37E] text-[#1C1A16] py-3.5 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                >
                  {submitting ? 'Verifying...' : 'Verify & Continue'}
                </button>

                <button
                  type="button"
                  onClick={() => setOtpStep(false)}
                  className="w-full text-center text-xs text-[#F6F1E7]/60 hover:text-[#F6F1E7] pt-1 cursor-pointer transition-colors"
                >
                  ← Change phone number ({phone})
                </button>
              </form>
            )}

            <div className="mt-8 pt-6 border-t border-white/10 text-center">
              <span className="text-xs text-[#F6F1E7]/70">New to AgriConnect? </span>
              <Link href="/signup" className="text-xs text-[#C9962C] hover:underline font-semibold ml-1">
                Create an account
              </Link>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Demo Assist info */}
      <footer className="px-6 lg:px-16 py-4 border-t border-[#6B6459]/15 bg-white/40 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-[#6B6459]">
          <div className="flex items-center gap-2">
            <span className="font-mono uppercase text-[10px] bg-[#34432B]/10 text-[#34432B] px-2 py-0.5 rounded font-semibold">
              Live Demo
            </span>
            <span>Pre-seeded accounts available for instant grading, listing, and procurement evaluation.</span>
          </div>
          <span className="font-mono text-[11px]">© 2026 AgriConnect. Direct Agricultural Intelligence.</span>
        </div>
      </footer>
    </div>
  );
}

