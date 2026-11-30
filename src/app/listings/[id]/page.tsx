'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  MapPin,
  Award,
  Loader2,
  AlertTriangle,
  Info,
  CheckCircle,
  MessageSquare,
  Sparkles,
  Inbox,
  TrendingUp
} from 'lucide-react';

interface Listing {
  id: string;
  cropName: string;
  quantity: number;
  unit: string;
  askingPricePerUnit: number;
  qualityGrade: string;
  qualityConfidence: number;
  marketPriceLow: number;
  marketPriceHigh: number;
  status: string;
  createdAt: string;
  imageUrls: string;
  farmer: {
    id: string;
    name: string;
    phone: string;
    district: string;
    state: string;
    verified: boolean;
  };
}

export default function ListingDetailPage() {
  const { user } = useAuth();
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [togglingStatus, setTogglingStatus] = useState(false);

  const handleOwnerToggleStatus = async () => {
    if (!user || !listing) return;
    const newStatus = listing.status === 'ACTIVE' ? 'SOLD' : 'ACTIVE';
    setTogglingStatus(true);
    try {
      const res = await fetch(`/api/listings/${listing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          farmerId: user.id,
          status: newStatus,
        }),
      });
      if (res.ok) {
        setListing(prev => prev ? { ...prev, status: newStatus } : null);
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to update listing status');
      }
    } catch (err) {
      console.error('Owner status toggle error:', err);
      alert('Network error updating status');
    } finally {
      setTogglingStatus(false);
    }
  };

  useEffect(() => {
    if (!id) return;

    async function loadListingDetails() {
      try {
        const res = await fetch(`/api/listings/${id}`);
        const data = await res.json();
        if (res.ok) {
          setListing(data.listing);
        } else {
          setError('Failed to find listing details.');
        }
      } catch (err) {
        console.error('Error fetching listing details:', err);
        setError('Network error loading details.');
      } finally {
        setLoading(false);
      }
    }

    loadListingDetails();
  }, [id]);

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !listing) return;

    if (!message.trim()) {
      alert('Please enter a message before sending.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId: listing.id,
          buyerId: user.id,
          message: message,
        }),
      });

      if (res.ok) {
        setSuccess(true);
        setMessage('');
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to submit inquiry.');
      }
    } catch (err) {
      console.error(err);
      alert('Network error submitting inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F1E7] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#C9962C] animate-spin" />
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="min-h-screen bg-[#F6F1E7] flex flex-col items-center justify-center p-6 text-center">
        <h2 className="font-serif text-2xl font-bold text-[#1C1A16] mb-2">Produce listing not found</h2>
        <p className="text-xs text-[#6B6459] mb-4">The listing ID may be invalid or has been archived.</p>
        <button
          onClick={() => router.back()}
          className="bg-[#34432B] text-white px-4 py-2 rounded text-xs transition-all"
        >
          Go Back
        </button>
      </div>
    );
  }

const defaultPhotos: Record<string, string> = {
  Tomatoes: '/images/mock-tomatoes.jpg',
  Wheat: '/images/mock-wheat.jpg',
  Potatoes: '/images/mock-potatoes.jpg',
  Onions: '/images/mock-onions.jpg',
  Rice: '/images/mock-rice.jpg',
};

  const isFarmerOwner = user && user.id === listing.farmer.id;
  const isBuyerRole = user && user.role === 'BUYER';
  
  // Calculate price differences for advisory
  const marketAvg = Math.round(((listing.marketPriceLow + listing.marketPriceHigh) / 2) * 10) / 10;
  const isAskingPriceHigh = listing.askingPricePerUnit > listing.marketPriceHigh;
  const isAskingPriceLow = listing.askingPricePerUnit < listing.marketPriceLow;

  // Mock visual defects based on grade for detail view
  const mockDefects: Record<string, string[]> = {
    A: [],
    B: ['Minor skin scarring (<10%)', 'Slight size variation'],
    C: ['Visual surface blemishes (>25%)', 'Discoloration', 'Soft skin spots'],
  };
  const defects = mockDefects[listing.qualityGrade] || [];

  const photoSrc = (listing.imageUrls && listing.imageUrls.trim().length > 0)
    ? listing.imageUrls.split(',')[0].trim()
    : defaultPhotos[listing.cropName] || '/images/mock-placeholder.jpg';

  return (
    <div className="min-h-screen bg-organic-canvas text-[#1C1A16] flex flex-col justify-between selection:bg-[#C9962C]/20 selection:text-[#C9962C] relative overflow-x-hidden">
      {/* Ambient Glow Orbs for visual depth */}
      <div className="fixed top-12 left-1/4 w-[500px] h-[500px] bg-[#C9962C]/8 rounded-full blur-[100px] pointer-events-none -z-10" />
      <div className="fixed bottom-20 right-1/4 w-[550px] h-[550px] bg-[#34432B]/7 rounded-full blur-[110px] pointer-events-none -z-10" />

      {/* Header */}
      <header className="px-6 py-4 border-b border-[#6B6459]/15 bg-white/60 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <button 
            onClick={() => router.back()}
            className="flex items-center gap-2 text-sm text-[#6B6459] hover:text-[#1C1A16] transition-colors cursor-pointer font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Go Back</span>
          </button>
          <span className="font-mono text-xs uppercase tracking-widest text-[#6B6459] bg-white/70 px-3 py-1 rounded-full border border-[#6B6459]/15">Inspect Produce Batch</span>
        </div>
      </header>

      {/* Main details content */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-3 gap-8 my-4">
        {/* Left 2 Columns: Inspection report & specifications */}
        <div className="lg:col-span-2 space-y-8">
          {/* Crop Image Display */}
          <div className="relative rounded-2xl overflow-hidden border border-[#6B6459]/20 shadow-md aspect-video max-h-[380px] bg-white flex items-center justify-center hover-zoom-container">
            <img 
              src={photoSrc} 
              alt={`${listing.cropName} crop batch`} 
              className="w-full h-full object-cover hover-zoom-img"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/images/mock-placeholder.jpg';
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
          </div>

          {/* Produce specs */}
          <div className="glass-card p-6 md:p-8 rounded-2xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <h1 className="font-serif text-3xl font-bold tracking-tight text-[#1C1A16]">{listing.cropName}</h1>
                <p className="text-xs text-[#6B6459] mt-1.5 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#C9962C]" />
                  <span>Harvested in {listing.farmer.district}, {listing.farmer.state}</span>
                </p>
              </div>
              <div className="bg-[#F6F1E7]/70 p-3 rounded border border-[#6B6459]/15 flex items-center gap-3">
                <span className="h-7 w-7 bg-[#34432B] text-[#F6F1E7] font-mono text-sm font-bold rounded flex items-center justify-center shadow">
                  {listing.qualityGrade}
                </span>
                <div>
                  <div className="text-[9px] font-mono uppercase text-[#6B6459] leading-none flex items-center gap-0.5">
                    <span>AI Quality Score</span>
                  </div>
                  <span className="text-xs font-mono font-bold leading-tight block">
                    Confidence: {listing.qualityConfidence}%
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-6 pt-6 border-t border-[#6B6459]/15">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#6B6459]">Produce Volume</span>
                <p className="font-mono text-lg font-bold text-[#1C1A16] mt-0.5">{listing.quantity} {listing.unit}</p>
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#6B6459]">Asking Price</span>
                <p className="font-mono text-lg font-bold text-[#C9962C] mt-0.5">₹{listing.askingPricePerUnit.toLocaleString()} <span className="text-xs text-[#6B6459] font-normal">/ {listing.unit}</span></p>
              </div>
              <div className="col-span-2 md:col-span-1">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#6B6459]">Status</span>
                <p className="font-mono text-sm font-bold mt-1 inline-block bg-[#34432B]/10 text-[#34432B] px-2 py-0.5 rounded uppercase">
                  {listing.status}
                </p>
              </div>
            </div>
          </div>

          {/* CropVision Report Card */}
          <div className="glass-card p-6 md:p-8 rounded-2xl space-y-5">
            <h2 className="font-serif text-xl font-bold flex items-center gap-2 border-b border-[#6B6459]/10 pb-3">
              <Sparkles className="w-5 h-5 text-[#C9962C]" />
              <span>CropVision Quality Diagnostics</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
              <div className="md:col-span-1 flex flex-col items-center justify-center p-4 bg-[#F6F1E7]/50 rounded-lg border border-[#6B6459]/15 text-center">
                <span className="text-[10px] font-mono uppercase text-[#6B6459] tracking-wider mb-2">Assigned Grade</span>
                <span className="h-16 w-16 bg-[#34432B] text-white font-mono text-3xl font-extrabold rounded-lg flex items-center justify-center border-2 border-[#C9962C]/30 shadow-md">
                  {listing.qualityGrade}
                </span>
                <span className="text-[10px] text-[#6B6459] mt-3 font-mono">Pixel Confidence: {listing.qualityConfidence}%</span>
              </div>

              <div className="md:col-span-2 space-y-4">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#6B6459] block mb-1">Visual Anomalies & defects</span>
                  {defects.length === 0 ? (
                    <p className="text-xs text-[#34432B] font-semibold flex items-center gap-1.5">
                      <CheckCircle className="w-4 h-4" />
                      <span>No major anomalies detected. Visual surfaces are clean and uniform.</span>
                    </p>
                  ) : (
                    <ul className="text-xs text-[#8B5E3C] space-y-1.5 pl-4 list-disc font-medium">
                      {defects.map((defect, i) => (
                        <li key={i}>{defect}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="p-3.5 bg-[#F6F1E7]/70 rounded border border-[#6B6459]/15 text-xs leading-relaxed text-[#6B6459] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#C9962C] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#1C1A16] block mb-0.5">AI Preliminary Grading:</strong> This score is based on pixel color consistency and skin texture analysis. It is an advisory estimate and does not constitute a certified physical inspection or commercial guarantee.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Fair-Price Predictor advisor */}
          <div className="glass-card p-6 md:p-8 rounded-2xl space-y-5">
            <h2 className="font-serif text-xl font-bold flex items-center gap-2 border-b border-[#6B6459]/10 pb-3">
              <TrendingUp className="w-5 h-5 text-[#34432B]" />
              <span>Fair-Price Market Advisory</span>
            </h2>

            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-2">
                <div>
                  <span className="text-[10px] font-mono uppercase text-[#6B6459]">Regional Benchmark Range</span>
                  <p className="font-mono text-base font-bold text-[#1C1A16] mt-0.5">₹{listing.marketPriceLow} - ₹{listing.marketPriceHigh}</p>
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase text-[#6B6459]">District Moving Average</span>
                  <p className="font-mono text-base font-bold text-[#1C1A16] mt-0.5">₹{marketAvg}</p>
                </div>
                <div className="col-span-2 md:col-span-1">
                  <span className="text-[10px] font-mono uppercase text-[#6B6459]">Asking price status</span>
                  <div className="mt-1">
                    {isAskingPriceHigh ? (
                      <span className="text-[10px] font-mono font-bold bg-[#8B5E3C]/10 text-[#8B5E3C] px-2 py-0.5 rounded">
                        Above Average
                      </span>
                    ) : isAskingPriceLow ? (
                      <span className="text-[10px] font-mono font-bold bg-[#34432B]/10 text-[#34432B] px-2 py-0.5 rounded">
                        Competitive Rate
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono font-bold bg-[#34432B]/10 text-[#34432B] px-2 py-0.5 rounded">
                        Optimal Market Fit
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Price visual range bar */}
              <div className="space-y-1.5 pt-2">
                <div className="flex justify-between text-[9px] font-mono text-[#6B6459] px-1">
                  <span>Low: ₹{listing.marketPriceLow}</span>
                  <span className="text-[#34432B]">Avg: ₹{marketAvg}</span>
                  <span>High: ₹{listing.marketPriceHigh}</span>
                </div>
                {/* Visual horizontal range bar */}
                <div className="h-2.5 w-full bg-[#F6F1E7] rounded-full overflow-hidden border border-[#6B6459]/20 relative">
                  <div className="absolute top-0 bottom-0 left-[20%] right-[20%] bg-[#34432B]/20" /> {/* Fair range highlight */}
                  <div className="absolute top-0 bottom-0 left-[50%] w-[2px] bg-[#34432B]" /> {/* Average line */}
                  
                  {/* Asking price point indicator */}
                  {(() => {
                    const low = listing.marketPriceLow;
                    const high = listing.marketPriceHigh;
                    const val = listing.askingPricePerUnit;
                    // map val percentage between low-30% and high+30%
                    const minBound = low * 0.7;
                    const maxBound = high * 1.3;
                    const percentage = Math.min(Math.max(((val - minBound) / (maxBound - minBound)) * 100, 5), 95);
                    return (
                      <div 
                        className="absolute h-4 w-4 rounded-full bg-[#C9962C] border-2 border-[#1C1A16] -top-[3px] -ml-2 shadow-sm transition-all"
                        style={{ left: `${percentage}%` }}
                        title={`Asking Price: ₹${val}`}
                      />
                    );
                  })()}
                </div>
                <div className="flex justify-between text-[8px] font-mono text-[#6B6459]/75 px-1 pt-0.5">
                  <span>Lower Limit</span>
                  <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#C9962C] inline-block" /> Asking Rate</span>
                  <span>Upper Limit</span>
                </div>
              </div>

              <div className="p-3 bg-[#F6F1E7]/70 rounded border border-[#6B6459]/15 text-xs text-[#6B6459] leading-relaxed flex items-start gap-2">
                <Info className="w-4 h-4 text-[#C9962C] shrink-0 mt-0.5" />
                <div>
                  <strong>AI Price Check:</strong> The asking price of ₹{listing.askingPricePerUnit} is compared with district mandis/FPOs. Ranges represent seasonal moving averages.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Farmer info and Contact Inquiry panel */}
        <div className="space-y-6">
          {/* Farmer profile */}
          <div className="glass-card p-6 rounded-2xl space-y-4">
            <h3 className="font-serif font-bold text-base text-[#1C1A16] border-b border-[#6B6459]/10 pb-2">
              Farmer Profile
            </h3>
            
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-[#34432B] text-white rounded-full flex items-center justify-center font-bold font-serif text-lg border border-[#C9962C]/30 shadow-sm">
                {listing.farmer.name.charAt(0)}
              </div>
              <div>
                <h4 className="font-serif font-bold text-sm text-[#1C1A16]">{listing.farmer.name}</h4>
                <p className="text-xs text-[#6B6459] flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-[#C9962C]" />
                  <span>{listing.farmer.district}, {listing.farmer.state}</span>
                </p>
              </div>
            </div>

            {listing.farmer.verified && (
              <div className="p-3 bg-[#34432B]/10 border border-[#34432B]/25 rounded text-xs text-[#34432B] flex items-center gap-2">
                <Award className="w-4 h-4 text-[#C9962C]" />
                <span className="font-semibold">Phone Verified Sourcing Contact</span>
              </div>
            )}
            
            <div className="text-xs text-[#6B6459] leading-relaxed pt-2 border-t border-[#6B6459]/10">
              <p>
                AgriConnect is a digital B2B channel bridging farmers and buyers alongside traditional FPOs. All trade terms (loading, transport, quality check) are finalized directly.
              </p>
            </div>
          </div>

          {/* Inquiry form panel */}
          <div className="glass-card p-6 rounded-2xl space-y-4">
            <h3 className="font-serif font-bold text-base text-[#1C1A16] border-b border-[#6B6459]/10 pb-2 flex items-center gap-1.5">
              <MessageSquare className="w-4.5 h-4.5 text-[#34432B]" />
              <span>Bulk Order Inquiry</span>
            </h3>

            {success ? (
              <div className="p-4 bg-[#34432B]/10 border border-[#34432B]/25 rounded text-center space-y-3">
                <CheckCircle className="w-10 h-10 text-[#C9962C] mx-auto" />
                <h4 className="font-serif font-bold text-sm text-[#1C1A16]">Inquiry Sent Successfully</h4>
                <p className="text-xs text-[#6B6459] leading-relaxed">
                  The farmer has received your sourcing message and contact credentials. You can view progress on your buyer dashboard.
                </p>
                <div className="pt-2">
                  <Link 
                    href="/buyer/dashboard"
                    className="bg-[#34432B] hover:bg-[#1C1A16] text-[#F6F1E7] text-xs px-4 py-2 rounded font-medium transition-all inline-block cursor-pointer"
                  >
                    Go to Dashboard
                  </Link>
                </div>
              </div>
            ) : isFarmerOwner ? (
              <div className="p-4 bg-[#F6F1E7]/70 rounded border border-[#6B6459]/15 text-xs text-[#1C1A16] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase text-[#6B6459] font-bold">Listing Management</span>
                  <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded font-semibold ${
                    listing.status === 'ACTIVE' ? 'bg-[#34432B]/10 text-[#34432B]' : 'bg-[#8B5E3C]/15 text-[#8B5E3C]'
                  }`}>
                    {listing.status}
                  </span>
                </div>
                <p className="text-[#6B6459] text-[11px] leading-relaxed">
                  You are the author of this listing. You can update availability or view incoming buyer inquiries.
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={togglingStatus}
                    onClick={handleOwnerToggleStatus}
                    className="flex-1 bg-[#1C1A16] hover:bg-[#C9962C] hover:text-[#1C1A16] text-[#F6F1E7] text-xs font-medium py-2 px-3 rounded transition-colors cursor-pointer text-center"
                  >
                    {togglingStatus ? 'Updating...' : listing.status === 'ACTIVE' ? 'Mark as Sold' : 'Reactivate Listing'}
                  </button>
                  <Link 
                    href="/farmer/dashboard" 
                    className="border border-[#6B6459]/30 hover:border-[#1C1A16] text-[#1C1A16] text-xs py-2 px-3 rounded transition-colors cursor-pointer text-center font-medium"
                  >
                    Dashboard
                  </Link>
                </div>
              </div>
            ) : isBuyerRole ? (
              <form onSubmit={handleInquirySubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[#6B6459] mb-1">
                    Your Sourcing Inquiry Message
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Ask about loading, packaging, delivery options, or minimum trade volume checks..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full p-3 bg-white border border-[#6B6459]/40 rounded text-xs text-[#1C1A16] focus:outline-none focus:border-[#C9962C]"
                    disabled={submitting}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#C9962C] hover:bg-[#C9962C]/90 text-[#1C1A16] py-3 rounded font-medium text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Sending Sourcing Request...</span>
                    </>
                  ) : (
                    <span>Submit Sourcing Inquiry</span>
                  )}
                </button>
              </form>
            ) : user ? (
              <div className="p-4 bg-[#8B5E3C]/10 border border-[#8B5E3C]/35 rounded text-xs text-[#8B5E3C] leading-relaxed">
                You are currently logged in as a <strong>Farmer</strong>. Sourcing inquiries are reserved for commercial buyer profiles. Log out to register a buyer profile.
              </div>
            ) : (
              <div className="p-4 bg-[#F6F1E7]/80 border border-[#6B6459]/15 rounded text-center space-y-3">
                <Inbox className="w-8 h-8 text-[#6B6459]/40 mx-auto" />
                <h4 className="font-serif font-bold text-sm text-[#1C1A16]">Access Restricted</h4>
                <p className="text-xs text-[#6B6459]">
                  Log in with your commercial buyer profile to contact this farmer or submit inquiries.
                </p>
                <div className="pt-2">
                  <Link 
                    href="/login"
                    className="bg-[#C9962C] hover:bg-[#C9962C]/90 text-[#1C1A16] text-xs px-4 py-2 rounded font-medium transition-all inline-block cursor-pointer"
                  >
                    Log In / Access
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-6 py-6 border-t border-[#6B6459]/10 bg-white/20 text-center">
        <span className="text-[10px] text-[#6B6459]">© 2026 AgriConnect. Quality metrics are advisory. Sourced directly from local FPOs.</span>
      </footer>
    </div>
  );
}
