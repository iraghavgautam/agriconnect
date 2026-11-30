'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Plus, 
  MapPin, 
  Phone, 
  Award, 
  Loader2, 
  LogOut, 
  Inbox, 
  TrendingUp, 
  Trash2,
  CheckCircle2,
  Package,
  MessageSquare,
  Calendar,
  Sparkles,
  ExternalLink
} from 'lucide-react';

interface Listing {
  id: string;
  cropName: string;
  quantity: number;
  unit: string;
  askingPricePerUnit: number;
  qualityGrade: string;
  qualityConfidence: number;
  status: string;
  imageUrls?: string;
  createdAt: string;
}

interface Inquiry {
  id: string;
  message: string;
  status: string;
  createdAt: string;
  buyer: {
    name: string;
    phone: string;
    district: string;
    state: string;
  };
  listing: {
    cropName: string;
    quantity: number;
    unit: string;
  };
}

const defaultPhotos: Record<string, string> = {
  Tomatoes: '/images/mock-tomatoes.jpg',
  Wheat: '/images/mock-wheat.jpg',
  Potatoes: '/images/mock-potatoes.jpg',
  Onions: '/images/mock-onions.jpg',
  Rice: '/images/mock-rice.jpg',
};

export default function FarmerDashboard() {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();
  const [listings, setListings] = useState<Listing[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user && user.role !== 'FARMER') {
      router.push('/buyer/dashboard');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;

    const farmerId = user.id;

    async function loadDashboardData() {
      try {
        // Fetch farmer's listings
        const listRes = await fetch(`/api/listings?farmerId=${farmerId}`);
        const listData = await listRes.json();

        // Fetch farmer's received inquiries
        const inqRes = await fetch(`/api/inquiries?farmerId=${farmerId}`);
        const inqData = await inqRes.json();

        if (listRes.ok) setListings(listData.listings || []);
        if (inqRes.ok) setInquiries(inqData.inquiries || []);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, [user]);

  const handleToggleStatus = async (listingId: string, currentStatus: string) => {
    if (!user) return;
    const newStatus = currentStatus === 'ACTIVE' ? 'SOLD' : 'ACTIVE';
    setUpdatingId(listingId);
    try {
      const res = await fetch(`/api/listings/${listingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          farmerId: user.id,
          status: newStatus,
        }),
      });
      if (res.ok) {
        setListings(prev => prev.map(item => item.id === listingId ? { ...item, status: newStatus } : item));
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to update status');
      }
    } catch (err) {
      console.error('Status toggle error:', err);
      alert('Network error updating status');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteListing = async (listingId: string) => {
    if (!user) return;
    if (!confirm('Are you sure you want to remove this crop listing?')) return;
    setUpdatingId(listingId);
    try {
      const res = await fetch(`/api/listings/${listingId}?farmerId=${user.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setListings(prev => prev.filter(item => item.id !== listingId));
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to delete listing');
      }
    } catch (err) {
      console.error('Delete listing error:', err);
      alert('Network error deleting listing');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleUpdateInquiryStatus = async (inquiryId: string, nextStatus: string) => {
    try {
      const res = await fetch('/api/inquiries', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiryId,
          status: nextStatus,
        }),
      });
      if (res.ok) {
        setInquiries(prev => prev.map(inq => inq.id === inquiryId ? { ...inq, status: nextStatus } : inq));
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to update inquiry status');
      }
    } catch (err) {
      console.error('Inquiry status update error:', err);
      alert('Network error updating inquiry status');
    }
  };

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
                {user.verified && (
                  <span className="bg-[#34432B] text-[#F6F1E7] text-[10px] px-2.5 py-0.5 rounded-full border border-[#C9962C]/40 flex items-center gap-1 shadow-xs">
                    <Award className="w-3 h-3 text-[#C9962C]" />
                    <span className="font-medium">Verified Farmer</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6B6459] flex items-center gap-3 mt-0.5 font-mono">
                <span className="flex items-center gap-1"><MapPin className="w-3 h-3 text-[#C9962C]" /> {user.district}, {user.state}</span>
                <span className="flex items-center gap-1"><Phone className="w-3 h-3 text-white/70" /> {user.phone}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <Link 
              href="/farmer/listings/new" 
              className="flex-1 md:flex-initial bg-[#C9962C] hover:bg-[#C9962C]/90 text-[#1C1A16] px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 transition-all shadow-md hover:shadow-lg cursor-pointer transform hover:-translate-y-0.5"
            >
              <Plus className="w-4 h-4" />
              <span>List New Crop</span>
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
          {/* Enhanced Glassmorphic Stats Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="glass-card-dark p-5 rounded-2xl relative overflow-hidden group">
              <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-[#C9962C]/15 rounded-full blur-xl group-hover:scale-125 transition-transform duration-500" />
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#6B6459]">Total Harvest Listings</span>
                <div className="h-8 w-8 rounded-lg bg-[#C9962C]/20 border border-[#C9962C]/30 flex items-center justify-center text-[#C9962C]">
                  <Package className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <p className="font-serif text-3xl font-bold text-white">{listings.length}</p>
                <span className="text-[11px] font-mono text-white/50">total batches</span>
              </div>
            </div>

            <div className="glass-card-dark p-5 rounded-2xl relative overflow-hidden group">
              <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-emerald-500/15 rounded-full blur-xl group-hover:scale-125 transition-transform duration-500" />
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#6B6459]">Active on Marketplace</span>
                <div className="h-8 w-8 rounded-lg bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <p className="font-serif text-3xl font-bold text-[#C9962C]">
                  {listings.filter(l => l.status === 'ACTIVE').length}
                </p>
                <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                  Live for Buyers
                </span>
              </div>
            </div>

            <div className="glass-card-dark p-5 rounded-2xl relative overflow-hidden group">
              <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-[#8B5E3C]/20 rounded-full blur-xl group-hover:scale-125 transition-transform duration-500" />
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#6B6459]">Buyer Inquiries</span>
                <div className="h-8 w-8 rounded-lg bg-[#8B5E3C]/20 border border-[#8B5E3C]/40 flex items-center justify-center text-[#C9962C]">
                  <MessageSquare className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <p className="font-serif text-3xl font-bold text-white">{inquiries.length}</p>
                <span className="text-[11px] font-mono text-white/50">
                  {inquiries.filter(i => i.status === 'PENDING').length} awaiting reply
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left 2 Columns: Harvest Listings with High-Res Photos */}
            <div className="lg:col-span-2 space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-[#6B6459]/20">
                <h2 className="font-serif text-2xl font-bold flex items-center gap-2 text-[#1C1A16]">
                  <TrendingUp className="w-5 h-5 text-[#34432B]" />
                  <span>Your Produce for Sale</span>
                </h2>
                <span className="text-xs text-[#6B6459] font-mono bg-white/60 px-2.5 py-1 rounded-full border border-[#6B6459]/15 shadow-2xs">
                  {listings.length} item(s) listed
                </span>
              </div>

              {listings.length === 0 ? (
                <div className="glass-card rounded-2xl p-12 text-center border-dashed border-[#6B6459]/30">
                  <Inbox className="w-12 h-12 text-[#6B6459]/40 mx-auto mb-3" />
                  <h3 className="font-serif font-bold text-[#1C1A16] text-lg">No listings created yet</h3>
                  <p className="text-xs text-[#6B6459] max-w-xs mx-auto mt-1.5">
                    Click the &quot;List New Crop&quot; button above to publish your first bulk harvest with AI grading and voice tools!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {listings.map((item) => {
                    const photoSrc = (item.imageUrls && item.imageUrls.trim().length > 0)
                      ? item.imageUrls.split(',')[0].trim()
                      : defaultPhotos[item.cropName] || '/images/mock-placeholder.jpg';

                    return (
                      <div 
                        key={item.id} 
                        className="glass-card rounded-2xl overflow-hidden flex flex-col justify-between group relative"
                      >
                        {/* High-Resolution Crop Image Banner */}
                        <div className="relative h-48 w-full bg-[#1C1A16]/5 overflow-hidden">
                          {/* Next Image / Standard Img with fallback */}
                          <img
                            src={photoSrc}
                            alt={item.cropName}
                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = '/images/mock-placeholder.jpg';
                            }}
                          />
                          {/* Dark Scrim Gradient */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/20 pointer-events-none" />

                          {/* AI Quality Badge on Top Left */}
                          <div className="absolute top-3 left-3 flex items-center gap-1.5">
                            <span className="h-7 px-2.5 bg-[#34432B]/90 backdrop-blur-md text-white text-xs font-mono font-bold rounded-lg border border-white/20 shadow-md flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-[#C9962C]" />
                              <span>Grade {item.qualityGrade}</span>
                              <span className="text-[10px] text-[#C9962C] font-normal">({item.qualityConfidence}%)</span>
                            </span>
                          </div>

                          {/* Status Pill on Top Right */}
                          <div className="absolute top-3 right-3">
                            <span className={`text-[10px] font-mono uppercase px-2.5 py-1 rounded-full font-bold shadow-md backdrop-blur-md border ${
                              item.status === 'ACTIVE' 
                                ? 'bg-emerald-600/90 text-white border-emerald-400/40' 
                                : 'bg-amber-700/90 text-white border-amber-400/40'
                            }`}>
                              {item.status}
                            </span>
                          </div>

                          {/* Bottom Text Inside Photo Banner */}
                          <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-white drop-shadow">
                            <div>
                              <h3 className="font-serif text-xl font-bold tracking-tight text-white leading-none">{item.cropName}</h3>
                              <p className="text-[11px] text-white/80 font-mono mt-1.5 flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-[#C9962C]" />
                                <span>Listed {new Date(item.createdAt).toLocaleDateString()}</span>
                              </p>
                            </div>
                            <div className="text-right bg-black/45 backdrop-blur-xs px-2.5 py-1 rounded-lg border border-white/15">
                              <span className="text-[9px] font-mono uppercase tracking-wider text-white/70 block">Asking</span>
                              <span className="font-mono text-base font-bold text-[#F6F1E7]">₹{item.askingPricePerUnit.toLocaleString()} <span className="text-[11px] font-normal text-white/80">/{item.unit}</span></span>
                            </div>
                          </div>
                        </div>

                        {/* Card Details & Actions */}
                        <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                          <div className="grid grid-cols-2 gap-3 py-1 bg-[#F6F1E7]/50 rounded-xl p-3 border border-[#6B6459]/10">
                            <div>
                              <span className="text-[10px] font-mono uppercase tracking-wider text-[#6B6459] block">Available Quantity</span>
                              <p className="font-mono text-sm font-semibold text-[#1C1A16] mt-0.5">{item.quantity.toLocaleString()} {item.unit}</p>
                            </div>
                            <div>
                              <span className="text-[10px] font-mono uppercase tracking-wider text-[#6B6459] block">Est. Lot Value</span>
                              <p className="font-mono text-sm font-bold text-[#34432B] mt-0.5">
                                ₹{(item.quantity * item.askingPricePerUnit).toLocaleString()}
                              </p>
                            </div>
                          </div>

                          {/* Farmer Action Buttons */}
                          <div className="flex items-center gap-2 pt-1 border-t border-[#6B6459]/10">
                            <button
                              type="button"
                              disabled={updatingId === item.id}
                              onClick={() => handleToggleStatus(item.id, item.status)}
                              className={`flex-1 text-xs font-mono font-medium py-2 px-3 rounded-xl border transition-all cursor-pointer text-center ${
                                item.status === 'ACTIVE'
                                  ? 'border-amber-700/30 bg-amber-50/80 text-amber-900 hover:bg-amber-100'
                                  : 'border-emerald-700/30 bg-emerald-50/80 text-emerald-900 hover:bg-emerald-100'
                              }`}
                            >
                              {updatingId === item.id ? 'Updating...' : item.status === 'ACTIVE' ? 'Mark as Sold' : 'Reactivate'}
                            </button>
                            <button
                              type="button"
                              disabled={updatingId === item.id}
                              onClick={() => handleDeleteListing(item.id)}
                              className="p-2 rounded-xl text-red-600 hover:bg-red-50 border border-red-200/60 transition-colors cursor-pointer"
                              title="Delete listing"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Card Footer */}
                        <div className="px-4 py-3 bg-[#F6F1E7]/70 border-t border-[#6B6459]/10 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="h-6 w-6 rounded-md bg-[#34432B] text-white font-mono font-bold text-xs flex items-center justify-center">
                              {item.qualityGrade}
                            </span>
                            <span className="text-[11px] font-mono text-[#6B6459]">CropVision Verified</span>
                          </div>
                          <Link 
                            href={`/listings/${item.id}`}
                            className="text-xs text-[#34432B] hover:text-[#C9962C] font-semibold flex items-center gap-1 transition-colors group/link"
                          >
                            <span>Public View</span>
                            <ExternalLink className="w-3.5 h-3.5 transition-transform group-hover/link:translate-x-0.5" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Column: Inquiries feed */}
            <div className="space-y-6">
              <div className="pb-3 border-b border-[#6B6459]/20 flex items-center justify-between">
                <h2 className="font-serif text-2xl font-bold flex items-center gap-2 text-[#1C1A16]">
                  <Inbox className="w-5 h-5 text-[#8B5E3C]" />
                  <span>Buyer Inquiries</span>
                </h2>
                <span className="text-xs text-[#6B6459] font-mono bg-white/60 px-2.5 py-1 rounded-full border border-[#6B6459]/15 shadow-2xs">
                  {inquiries.length} received
                </span>
              </div>

              {inquiries.length === 0 ? (
                <div className="glass-card rounded-2xl p-8 text-center text-xs text-[#6B6459] border-dashed border-[#6B6459]/30">
                  No active inquiries received yet. When commercial buyers contact you, their messages and verified phone numbers will appear here.
                </div>
              ) : (
                <div className="space-y-4">
                  {inquiries.map((inq) => (
                    <div key={inq.id} className="glass-card p-5 rounded-2xl space-y-3.5 relative overflow-hidden">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="h-9 w-9 bg-[#34432B]/10 rounded-full flex items-center justify-center text-[#34432B] font-serif font-bold text-sm border border-[#34432B]/20">
                            {inq.buyer.name.charAt(0)}
                          </div>
                          <div>
                            <h4 className="font-serif font-bold text-sm text-[#1C1A16]">{inq.buyer.name}</h4>
                            <p className="text-[11px] text-[#6B6459] flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3 h-3 text-[#C9962C]" />
                              <span>{inq.buyer.district}, {inq.buyer.state}</span>
                            </p>
                          </div>
                        </div>
                        <span className={`text-[10px] font-mono uppercase px-2.5 py-1 rounded-full font-bold border ${
                          inq.status === 'PENDING'
                            ? 'bg-amber-500/15 text-amber-800 border-amber-500/30'
                            : inq.status === 'CONTACTED'
                            ? 'bg-blue-500/15 text-blue-800 border-blue-500/30'
                            : 'bg-emerald-500/15 text-emerald-800 border-emerald-500/30'
                        }`}>
                          {inq.status}
                        </span>
                      </div>

                      <div className="bg-[#F6F1E7]/70 p-3 rounded-xl border border-[#6B6459]/10 space-y-1">
                        <span className="text-[10px] font-mono uppercase text-[#6B6459] font-medium block">
                          Inquiry regarding: {inq.listing.cropName} ({inq.listing.quantity} {inq.listing.unit})
                        </span>
                        <p className="text-xs text-[#1C1A16] italic leading-relaxed">
                          &ldquo;{inq.message}&rdquo;
                        </p>
                      </div>

                      {/* Inquiry Lifecycle Controls */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#6B6459]/10">
                        <div className="flex items-center gap-1.5">
                          {inq.status === 'PENDING' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateInquiryStatus(inq.id, 'CONTACTED')}
                              className="text-[11px] font-mono bg-[#34432B]/10 hover:bg-[#34432B] hover:text-white text-[#34432B] px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                            >
                              Mark Contacted
                            </button>
                          )}
                          {inq.status !== 'COMPLETED' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateInquiryStatus(inq.id, 'COMPLETED')}
                              className="text-[11px] font-mono bg-[#C9962C]/20 hover:bg-[#C9962C] hover:text-[#1C1A16] text-[#8B5E3C] px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Complete Deal</span>
                            </button>
                          )}
                        </div>

                        <a 
                          href={`tel:${inq.buyer.phone}`}
                          className="bg-[#34432B] hover:bg-[#34432B]/90 text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all shadow-xs"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>Call Buyer</span>
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
