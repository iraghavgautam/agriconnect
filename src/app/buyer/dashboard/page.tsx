'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Search, 
  MapPin, 
  Phone, 
  Loader2, 
  LogOut, 
  Inbox, 
  TrendingUp, 
  ShoppingBag,
  Clock,
  ArrowRight,
  Package,
  CheckCircle2
} from 'lucide-react';

interface Inquiry {
  id: string;
  message: string;
  status: string;
  createdAt: string;
  listing: {
    id: string;
    cropName: string;
    quantity: number;
    unit: string;
    farmer: {
      name: string;
      phone: string;
      district: string;
      state: string;
    };
  };
}

export default function BuyerDashboard() {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user && user.role !== 'BUYER') {
      router.push('/farmer/dashboard');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;

    const buyerId = user.id;

    async function loadBuyerData() {
      try {
        const res = await fetch(`/api/inquiries?buyerId=${buyerId}`);
        const data = await res.json();
        if (res.ok) setInquiries(data.inquiries || []);
      } catch (err) {
        console.error('Failed to load buyer inquiries:', err);
      } finally {
        setLoading(false);
      }
    }

    loadBuyerData();
  }, [user]);

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-organic-canvas flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#C9962C] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-organic-canvas text-[#1C1A16] flex flex-col selection:bg-[#C9962C]/20 selection:text-[#C9962C] relative overflow-x-hidden">
      {/* Ambient Glow Orbs for visual depth */}
      <div className="fixed top-12 left-1/4 w-[500px] h-[500px] bg-[#C9962C]/10 rounded-full blur-[100px] pointer-events-none -z-10" />
      <div className="fixed bottom-20 right-1/4 w-[550px] h-[550px] bg-[#34432B]/8 rounded-full blur-[110px] pointer-events-none -z-10" />

      {/* Header bar */}
      <header className="bg-[#1C1A16]/95 backdrop-blur-md text-[#F6F1E7] px-6 py-4 border-b border-[#6B6459]/20 shadow-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 bg-[#34432B] rounded-full flex items-center justify-center text-[#F6F1E7] font-serif text-lg font-bold border border-[#C9962C]/40 shadow-inner">
              {user.name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-xl font-bold tracking-tight">{user.name}</h1>
                <span className="bg-[#34432B] text-[#F6F1E7] text-[10px] px-2.5 py-0.5 rounded-full border border-[#C9962C]/40 flex items-center gap-1 font-mono uppercase tracking-wide">
                  Verified Buyer
                </span>
              </div>
              <p className="text-xs text-[#6B6459] flex items-center gap-3 mt-0.5 font-mono">
                <span className="flex items-center gap-1"><MapPin className="w-3 h-3 text-[#C9962C]" /> {user.district}, {user.state}</span>
                <span className="flex items-center gap-1"><Phone className="w-3 h-3 text-white/70" /> {user.phone}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <Link
              href="/buyer/browse"
              className="flex-1 md:flex-initial bg-[#C9962C] hover:bg-[#C9962C]/90 text-[#1C1A16] px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 transition-all shadow-md hover:shadow-lg cursor-pointer transform hover:-translate-y-0.5"
            >
              <Search className="w-4 h-4" />
              <span>Browse Marketplace</span>
            </Link>
            <button
              onClick={logout}
              className="border border-[#6B6459]/40 hover:border-[#F6F1E7] text-[#6B6459] hover:text-[#F6F1E7] px-3.5 py-2.5 rounded-xl text-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer hover:bg-white/5"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main dashboard content */}
      {loading ? (
        <main className="flex-1 max-w-7xl w-full mx-auto p-6 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-[#C9962C] animate-spin" />
        </main>
      ) : (
        <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-8 my-2">
          {/* Enhanced Stats Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="glass-card-dark p-5 rounded-2xl relative overflow-hidden group">
              <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-[#C9962C]/15 rounded-full blur-xl group-hover:scale-125 transition-transform" />
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#6B6459]">Total Inquiries Sent</span>
                <div className="h-8 w-8 rounded-lg bg-[#C9962C]/20 border border-[#C9962C]/30 flex items-center justify-center text-[#C9962C]">
                  <Package className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <p className="font-serif text-3xl font-bold text-white">{inquiries.length}</p>
                <span className="text-[11px] font-mono text-white/50">bulk bids</span>
              </div>
            </div>

            <div className="glass-card-dark p-5 rounded-2xl relative overflow-hidden group">
              <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-amber-500/15 rounded-full blur-xl group-hover:scale-125 transition-transform" />
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#6B6459]">Awaiting Farmer Reply</span>
                <div className="h-8 w-8 rounded-lg bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-400">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <p className="font-serif text-3xl font-bold text-[#C9962C]">
                  {inquiries.filter(i => i.status === 'PENDING').length}
                </p>
                <span className="text-[11px] font-mono text-amber-400 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-full">
                  Pending
                </span>
              </div>
            </div>

            <div className="glass-card-dark p-5 rounded-2xl relative overflow-hidden group">
              <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-emerald-500/15 rounded-full blur-xl group-hover:scale-125 transition-transform" />
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#6B6459]">Contacted & In Talks</span>
                <div className="h-8 w-8 rounded-lg bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <p className="font-serif text-3xl font-bold text-white">
                  {inquiries.filter(i => i.status !== 'PENDING').length}
                </p>
                <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                  Active Dialogue
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left 2 Columns: Sent inquiries */}
            <div className="lg:col-span-2 space-y-6">
              <div className="pb-3 border-b border-[#6B6459]/20">
                <h2 className="font-serif text-xl font-bold flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-[#34432B]" />
                  <span>Your Bulk Produce Inquiries</span>
                </h2>
              </div>

              {inquiries.length === 0 ? (
                <div className="bg-white/40 border border-dashed border-[#6B6459]/30 rounded-lg p-12 text-center">
                  <Inbox className="w-12 h-12 text-[#6B6459]/40 mx-auto mb-3" />
                  <h3 className="font-medium text-[#1C1A16] text-base">No inquiries sent yet</h3>
                  <p className="text-xs text-[#6B6459] max-w-xs mx-auto mt-1.5 text-center">
                    Browse the marketplace to find high-grade crop listings, and send inquiries to contact farmers directly.
                  </p>
                  <Link 
                    href="/buyer/browse" 
                    className="inline-flex items-center gap-1.5 text-xs text-[#C9962C] font-semibold underline mt-4 hover:text-[#C9962C]/90"
                  >
                    <span>Find Crop Produce</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {inquiries.map((inq) => (
                    <div key={inq.id} className="glass-card p-6 rounded-2xl space-y-4 relative overflow-hidden">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#6B6459]/10">
                        <div>
                          <h3 className="font-serif text-xl font-bold text-[#1C1A16] flex items-center gap-2">
                            <span>{inq.listing.cropName}</span>
                            <span className="text-xs font-mono font-normal text-[#6B6459] bg-[#F6F1E7] px-2 py-0.5 rounded-full border border-[#6B6459]/15">
                              {inq.listing.quantity} {inq.listing.unit}
                            </span>
                          </h3>
                          <p className="text-xs text-[#6B6459] mt-1 font-mono">
                            Farmer: <strong className="text-[#1C1A16]">{inq.listing.farmer.name}</strong> | Phone: {inq.listing.farmer.phone}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`text-[10px] font-mono uppercase px-3 py-1 rounded-full font-bold border ${
                            inq.status === 'COMPLETED' 
                              ? 'bg-emerald-500/15 text-emerald-800 border-emerald-500/30' 
                              : inq.status === 'CONTACTED' 
                              ? 'bg-blue-500/15 text-blue-800 border-blue-500/30' 
                              : 'bg-amber-500/15 text-amber-800 border-amber-500/30'
                          }`}>
                            {inq.status}
                          </span>
                          <Link 
                            href={`/listings/${inq.listing.id}`}
                            className="text-xs text-[#34432B] hover:text-[#C9962C] font-semibold underline transition-colors"
                          >
                            View Listing
                          </Link>
                        </div>
                      </div>

                      <div className="bg-[#F6F1E7]/70 p-3.5 rounded-xl border border-[#6B6459]/10 text-xs text-[#1C1A16] leading-relaxed">
                        <span className="text-[9px] font-mono text-[#6B6459] block mb-1 uppercase tracking-wide font-medium">Your Message:</span>
                        <p className="italic">&ldquo;{inq.message}&rdquo;</p>
                      </div>

                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="text-[10px] text-[#6B6459] font-mono flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#C9962C]" />
                          Sent on {new Date(inq.createdAt).toLocaleDateString()}
                        </span>
                        <a 
                          href={`tel:${inq.listing.farmer.phone}`}
                          className="bg-[#34432B] hover:bg-[#34432B]/90 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>Call Farmer</span>
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Column: Buyer tips & marketplace overview */}
            <div className="space-y-6">
              <div className="pb-3 border-b border-[#6B6459]/20">
                <h2 className="font-serif text-xl font-bold flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-[#8B5E3C]" />
                  <span>Market Advisory</span>
                </h2>
              </div>
              <div className="glass-card p-6 rounded-2xl space-y-4">
                <h3 className="font-serif font-bold text-base text-[#1C1A16]">Direct Farmer Sourcing</h3>
                <p className="text-xs text-[#6B6459] leading-relaxed">
                  AgriConnect operates as a direct channel alongside regional FPOs and mandis. Use CropVision scores and Fair-Price estimates to benchmark visual quality and pricing ranges before initiating phone call agreements.
                </p>
                <div className="p-3.5 bg-[#F6F1E7]/70 border border-[#6B6459]/15 rounded-xl text-[11px] text-[#8B5E3C] leading-relaxed">
                  <strong>Verification Tip:</strong> Look for the <strong>Verified Farmer</strong> badge on listing cards, which represents validated telephone contacts.
                </div>
              </div>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
