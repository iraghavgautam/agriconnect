'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { User, MapPin, CheckCircle2, Sparkles } from 'lucide-react';

export default function SignupPage() {
  const { signup } = useAuth();
  const [role, setRole] = useState<'FARMER' | 'BUYER'>('FARMER');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState('');
  const [state, setState] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanPhone = phone.replace(/\D/g, '');
    if (!name || !cleanPhone || !district || !state) {
      setError('Please fill in all the required registration fields.');
      return;
    }

    if (cleanPhone.length !== 10 || !/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }

    setSubmitting(true);
    const result = await signup({ name, phone: cleanPhone, role, district, state });
    setSubmitting(false);

    if (!result.success) {
      setError(result.error || 'Failed to create account.');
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
              href="/login"
              className="text-xs font-mono uppercase tracking-wider bg-[#1C1A16] text-[#F6F1E7] hover:bg-[#C9962C] hover:text-[#1C1A16] px-4 py-2 rounded-full transition-all shadow-sm hidden sm:inline-block"
            >
              Log In
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Split Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 lg:px-16 py-10 lg:py-14 flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-16">
        {/* Left Column: Branding, Proposition & Feature Badges */}
        <div className="w-full lg:w-1/2 flex flex-col justify-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#C9962C]/15 border border-[#C9962C]/30 text-[#8B5E3C] font-mono text-xs uppercase tracking-widest mb-6 w-fit shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-[#C9962C]" />
            <span>GROW. CONNECT. TRADE.</span>
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#1C1A16] leading-[1.12] mb-6">
            India&apos;s smarter <br />
            <span className="text-[#34432B]">agricultural marketplace</span>
          </h1>

          <div className="space-y-1 mb-8">
            <p className="font-mono text-base sm:text-lg font-bold uppercase tracking-wider text-[#C9962C]">
              Farmers → Buyers
            </p>
            <p className="text-lg sm:text-xl text-[#6B6459] font-sans font-light">
              Direct. Transparent. Smarter.
            </p>
          </div>

          {/* Role selector buttons that sync directly to form */}
          <div className="flex flex-wrap items-center gap-3 mb-10">
            <button
              type="button"
              onClick={() => setRole('FARMER')}
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer shadow-sm ${
                role === 'FARMER'
                  ? 'bg-[#34432B] text-white ring-2 ring-[#34432B]/40 scale-102'
                  : 'bg-white/80 text-[#1C1A16] hover:bg-white border border-[#6B6459]/20'
              }`}
            >
              <span className="text-base">🌾</span>
              <span>I&apos;m a Farmer</span>
            </button>
            <button
              type="button"
              onClick={() => setRole('BUYER')}
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer shadow-sm ${
                role === 'BUYER'
                  ? 'bg-[#C9962C] text-[#1C1A16] ring-2 ring-[#C9962C]/40 scale-102'
                  : 'bg-white/80 text-[#1C1A16] hover:bg-white border border-[#6B6459]/20'
              }`}
            >
              <span className="text-base">🏢</span>
              <span>I&apos;m a Buyer</span>
            </button>
            <span className="text-xs font-mono text-[#6B6459]">
              {role === 'FARMER' ? 'Selected: Farmer (Direct seller)' : 'Selected: Buyer (Procurement)'}
            </span>
          </div>

          {/* Feature Badges from wireframe */}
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

        {/* Right Column: Sleek Registration Card */}
        <div className="w-full lg:w-[480px] flex-shrink-0">
          <div className="glass-card-dark text-[#F6F1E7] rounded-3xl p-8 sm:p-10 shadow-2xl relative overflow-hidden border border-white/10">
            <div className="absolute top-0 left-0 w-full h-[4px] bg-gradient-to-r from-[#C9962C] via-[#E2C37E] to-[#C9962C]" />

            <div className="mb-6">
              <h2 className="font-serif text-3xl font-bold tracking-tight text-[#F6F1E7]">
                Create Account
              </h2>
              <p className="text-sm text-[#F6F1E7]/70 mt-2">
                Join AgriConnect to trade harvest lots with verified quality.
              </p>
            </div>

            {error && (
              <div className="mb-5 p-3.5 bg-[#8B5E3C]/30 border border-[#C9962C]/40 text-[#F6F1E7] text-xs rounded-xl flex items-center gap-2">
                <span className="text-sm">⚠️</span>
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Role Toggle in form */}
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#F6F1E7]/80 mb-2">
                  Account Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('FARMER')}
                    className={`py-2 px-3 rounded-xl text-xs font-mono transition-all flex items-center justify-center gap-2 cursor-pointer border ${
                      role === 'FARMER'
                        ? 'bg-[#34432B] text-white border-[#C9962C]'
                        : 'bg-[#1C1A16] border-[#6B6459]/40 text-[#F6F1E7]/70 hover:border-white/40'
                    }`}
                  >
                    <CheckCircle2 className={`w-3.5 h-3.5 ${role === 'FARMER' ? 'text-[#C9962C]' : 'opacity-0'}`} />
                    <span>Farmer (Seller)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('BUYER')}
                    className={`py-2 px-3 rounded-xl text-xs font-mono transition-all flex items-center justify-center gap-2 cursor-pointer border ${
                      role === 'BUYER'
                        ? 'bg-[#C9962C] text-[#1C1A16] border-[#E2C37E] font-semibold'
                        : 'bg-[#1C1A16] border-[#6B6459]/40 text-[#F6F1E7]/70 hover:border-white/40'
                    }`}
                  >
                    <CheckCircle2 className={`w-3.5 h-3.5 ${role === 'BUYER' ? 'text-[#1C1A16]' : 'opacity-0'}`} />
                    <span>Buyer (Trader)</span>
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="name" className="block text-xs font-mono uppercase tracking-wider text-[#F6F1E7]/80 mb-1">
                  Full Name / Enterprise
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3.5 w-4 h-4 text-[#6B6459]" />
                  <input
                    id="name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ramesh Patel"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#1C1A16] border border-[#6B6459]/50 rounded-xl text-sm text-[#F6F1E7] focus:outline-none focus:border-[#C9962C]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="phone" className="block text-xs font-mono uppercase tracking-wider text-[#F6F1E7]/80 mb-1">
                  Phone Number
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
                    className="w-full pl-24 pr-4 py-2.5 bg-[#1C1A16] border border-[#6B6459]/50 rounded-xl text-sm font-mono text-[#F6F1E7] focus:outline-none focus:border-[#C9962C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="district" className="block text-xs font-mono uppercase tracking-wider text-[#F6F1E7]/80 mb-1">
                    District
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 w-3.5 h-3.5 text-[#6B6459]" />
                    <input
                      id="district"
                      type="text"
                      required
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      placeholder="e.g. Nashik"
                      className="w-full pl-9 pr-3 py-2.5 bg-[#1C1A16] border border-[#6B6459]/50 rounded-xl text-sm text-[#F6F1E7] focus:outline-none focus:border-[#C9962C]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="state" className="block text-xs font-mono uppercase tracking-wider text-[#F6F1E7]/80 mb-1">
                    State
                  </label>
                  <input
                    id="state"
                    type="text"
                    required
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="Maharashtra"
                    className="w-full px-3 py-2.5 bg-[#1C1A16] border border-[#6B6459]/50 rounded-xl text-sm text-[#F6F1E7] focus:outline-none focus:border-[#C9962C]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#C9962C] hover:bg-[#E2C37E] text-[#1C1A16] py-3.5 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg hover:shadow-[#C9962C]/20 mt-2"
              >
                {submitting ? 'Creating Account...' : 'Complete Registration'}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-white/10 text-center">
              <span className="text-xs text-[#F6F1E7]/70">Already registered? </span>
              <Link href="/login" className="text-xs text-[#C9962C] hover:underline font-semibold ml-1">
                Log in to account
              </Link>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-6 lg:px-16 py-4 border-t border-[#6B6459]/15 bg-white/40 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-[#6B6459]">
          <div className="flex items-center gap-2">
            <span className="font-mono uppercase text-[10px] bg-[#34432B]/10 text-[#34432B] px-2 py-0.5 rounded font-semibold">
              Secure Registration
            </span>
            <span>All accounts are verified and protected under India&apos;s Agricultural Electronic Registry standards.</span>
          </div>
          <span className="font-mono text-[11px]">© 2026 AgriConnect.</span>
        </div>
      </footer>
    </div>
  );
}

