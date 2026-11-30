'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import {
  MapPin,
  Loader2,
  SlidersHorizontal,
  ChevronRight,
  ArrowLeft,
  Info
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
  imageUrls: string;
  createdAt: string;
  farmer: {
    name: string;
    phone: string;
    district: string;
    state: string;
    verified: boolean;
  };
}

const defaultPhotos: Record<string, string> = {
  Tomatoes: '/images/mock-tomatoes.jpg',
  Wheat: '/images/mock-wheat.jpg',
  Potatoes: '/images/mock-potatoes.jpg',
  Onions: '/images/mock-onions.jpg',
  Rice: '/images/mock-rice.jpg',
};

export default function BuyerBrowse() {
  const { user, loading: authLoading } = useAuth();

  // Filter States
  const [searchCrop, setSearchCrop] = useState('All');
  const [filterDistrict, setFilterDistrict] = useState('All');
  const [filterGrade, setFilterGrade] = useState('All');

  // Listings Data
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  // Distinct values for filters
  const cropsList = ['All', 'Tomatoes', 'Wheat', 'Potatoes', 'Onions', 'Rice'];
  const districtsList = ['All', 'Nashik', 'Karnal', 'Shimla', 'Indore'];
  const gradesList = ['All', 'A', 'B', 'C'];

  useEffect(() => {
    let isMounted = true;

    async function loadListings() {
      setLoading(true);
      try {
        const queryParams = new URLSearchParams();
        if (searchCrop !== 'All') queryParams.append('cropName', searchCrop);
        if (filterDistrict !== 'All') queryParams.append('district', filterDistrict);
        if (filterGrade !== 'All') queryParams.append('grade', filterGrade);

        const res = await fetch(`/api/listings?${queryParams.toString()}`);
        const data = await res.json();
        if (isMounted && res.ok) {
          setListings(data.listings || []);
        }
      } catch (err) {
        console.error('Failed to query marketplace listings:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadListings();

    return () => {
      isMounted = false;
    };
  }, [searchCrop, filterDistrict, filterGrade]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-organic-canvas flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#C9962C] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-organic-canvas text-[#1C1A16] flex flex-col selection:bg-[#C9962C]/20 selection:text-[#C9962C] relative overflow-x-hidden">
      {/* Ambient Glow Orbs for visual depth */}
      <div className="fixed top-12 left-1/3 w-[500px] h-[500px] bg-[#C9962C]/8 rounded-full blur-[100px] pointer-events-none -z-10" />
      <div className="fixed bottom-20 right-1/4 w-[550px] h-[550px] bg-[#34432B]/7 rounded-full blur-[110px] pointer-events-none -z-10" />

      {/* Header bar */}
      <header className="bg-white/60 backdrop-blur-md px-6 py-4 border-b border-[#6B6459]/15 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link 
              href={user ? (user.role === 'FARMER' ? '/farmer/dashboard' : '/buyer/dashboard') : '/'} 
              className="text-[#6B6459] hover:text-[#1C1A16] transition-colors flex items-center gap-1.5 text-sm font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{user ? 'Back to Dashboard' : 'Back to Home'}</span>
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs uppercase tracking-widest text-[#6B6459] bg-white/70 px-3 py-1 rounded-full border border-[#6B6459]/15">Buyer Marketplace</span>
            {!user && (
              <Link href="/login" className="text-xs font-mono bg-[#1C1A16] text-[#F6F1E7] hover:bg-[#C9962C] hover:text-[#1C1A16] px-3.5 py-1.5 rounded-full transition-colors">
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-8 my-2">
        <div>
          <h1 className="font-serif text-3xl md:text-4xl font-bold tracking-tight text-[#1C1A16]">Explore Crop Listings</h1>
          <p className="text-xs text-[#6B6459] mt-1.5 font-sans">
            Discover verified crop harvests listed by local farmers in Nashik, Karnal, Shimla, and Indore.
          </p>
        </div>

        {/* Filters Matrix panel */}
        <div className="glass-card-dark p-6 rounded-2xl shadow-lg space-y-5">
          <div className="flex items-center gap-2 font-mono text-xs text-[#C9962C] border-b border-[#6B6459]/20 pb-2">
            <SlidersHorizontal className="w-4 h-4" />
            <span>FILTER PRODUCE ARCHIVE</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Crop filter */}
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-wider text-[#6B6459] mb-1.5">
                Crop Name
              </label>
              <select
                value={searchCrop}
                onChange={(e) => setSearchCrop(e.target.value)}
                className="w-full px-3 py-2 bg-[#1C1A16] border border-[#6B6459]/40 rounded text-xs text-[#F6F1E7] focus:outline-none focus:border-[#C9962C]"
              >
                {cropsList.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            {/* District filter */}
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-wider text-[#6B6459] mb-1.5">
                District / Region
              </label>
              <select
                value={filterDistrict}
                onChange={(e) => setFilterDistrict(e.target.value)}
                className="w-full px-3 py-2 bg-[#1C1A16] border border-[#6B6459]/40 rounded text-xs text-[#F6F1E7] focus:outline-none focus:border-[#C9962C]"
              >
                {districtsList.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>

            {/* Grade filter */}
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-wider text-[#6B6459] mb-1.5">
                CropVision Quality Grade
              </label>
              <select
                value={filterGrade}
                onChange={(e) => setFilterGrade(e.target.value)}
                className="w-full px-3 py-2 bg-[#1C1A16] border border-[#6B6459]/40 rounded text-xs text-[#F6F1E7] focus:outline-none focus:border-[#C9962C]"
              >
                {gradesList.map(g => <option key={g} value={g}>{g === 'All' ? 'All Grades' : `Grade ${g}`}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Listings Display Grid */}
        {loading ? (
          <div className="py-20 flex justify-center">
            <Loader2 className="w-8 h-8 text-[#C9962C] animate-spin" />
          </div>
        ) : listings.length === 0 ? (
          <div className="bg-white/40 border border-dashed border-[#6B6459]/30 rounded-lg p-12 text-center">
            <h3 className="font-serif font-bold text-lg text-[#1C1A16]">No matching harvests found</h3>
            <p className="text-xs text-[#6B6459] max-w-sm mx-auto mt-2">
              Try adjusting your filter combinations (e.g. looking for &quot;All Crops&quot; or other &quot;Districts&quot;).
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((item) => {
              const photoSrc = (item.imageUrls && item.imageUrls.trim().length > 0)
                ? item.imageUrls.split(',')[0].trim()
                : defaultPhotos[item.cropName] || '/images/mock-placeholder.jpg';

              return (
                <div 
                  key={item.id} 
                  className="glass-card rounded-2xl overflow-hidden flex flex-col justify-between group relative"
                >
                  {/* Visual Crop banner */}
                  <div className="h-44 relative flex items-center justify-center overflow-hidden border-b border-[#6B6459]/10">
                    <img 
                      src={photoSrc} 
                      alt={item.cropName} 
                      className="absolute inset-0 w-full h-full object-cover z-0 group-hover:scale-105 transition-transform duration-700"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = '/images/mock-placeholder.jpg';
                      }}
                    />
                    {/* Overlay for contrast */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/30 z-10" />

                    {/* Top Grade Badge */}
                    <div className="absolute top-3 left-3 z-20">
                      <span className="h-7 px-2.5 bg-[#34432B]/90 backdrop-blur-md text-white text-xs font-mono font-bold rounded-lg border border-white/20 shadow-md flex items-center gap-1.5">
                        <span className="text-[10px] text-[#C9962C]">Grade</span>
                        <span>{item.qualityGrade}</span>
                        <span className="text-[10px] text-white/70 font-normal">({item.qualityConfidence}%)</span>
                      </span>
                    </div>

                    <div className="absolute bottom-3 left-3 bg-black/60 text-[#F6F1E7] text-[10px] font-mono px-2.5 py-1 rounded-lg flex items-center gap-1.5 border border-white/20 shadow-sm z-20 backdrop-blur-xs">
                      <MapPin className="w-3.5 h-3.5 text-[#C9962C]" />
                      <span>{item.farmer.district}, {item.farmer.state}</span>
                    </div>

                    <div className="absolute bottom-3 right-3 text-right z-20 bg-black/60 px-2.5 py-1 rounded-lg border border-white/20 backdrop-blur-xs">
                      <span className="text-[9px] font-mono uppercase tracking-wider text-white/70 block leading-none mb-0.5">Price</span>
                      <p className="font-mono text-sm font-bold text-[#F6F1E7]">₹{item.askingPricePerUnit.toLocaleString()} <span className="text-[10px] font-normal text-white/80">/{item.unit}</span></p>
                    </div>
                  </div>

                  {/* Card details */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-serif text-xl font-bold text-[#1C1A16]">{item.cropName}</h3>
                          <p className="text-xs text-[#6B6459] mt-0.5 flex items-center gap-1">
                            <span>Farmer: {item.farmer.name}</span>
                            {item.farmer.verified && (
                              <span className="inline-flex items-center text-[10px] text-[#34432B] font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                                Verified
                              </span>
                            )}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-[9px] font-mono uppercase text-[#6B6459] block">Available</span>
                          <p className="font-mono text-sm font-bold text-[#1C1A16]">{item.quantity} {item.unit}</p>
                        </div>
                      </div>

                      <div className="bg-[#F6F1E7]/60 p-3 rounded-xl border border-[#6B6459]/15 flex items-center justify-between mt-3.5">
                        <div className="flex items-center gap-2">
                          <span className="h-6 w-6 bg-[#34432B] text-[#F6F1E7] text-xs font-mono font-bold rounded flex items-center justify-center shadow-xs">
                            {item.qualityGrade}
                          </span>
                          <div>
                            <div className="text-[8px] font-mono uppercase text-[#6B6459] leading-none flex items-center gap-0.5">
                              <span>CropVision Verified</span>
                              <Info className="w-2.5 h-2.5 text-[#C9962C] shrink-0" />
                            </div>
                            <span className="text-[10px] font-mono font-semibold text-[#1C1A16] leading-tight block mt-0.5">
                              {item.qualityConfidence}% Confidence
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-[9px] font-mono uppercase text-[#6B6459] block leading-none mb-0.5">Est. Lot Value</span>
                          <p className="font-mono text-xs font-bold text-[#34432B]">₹{(item.quantity * item.askingPricePerUnit).toLocaleString()}</p>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#6B6459]/10 flex items-center justify-between">
                      <span className="text-[10px] font-mono text-[#6B6459]">Listed {new Date(item.createdAt).toLocaleDateString()}</span>
                      <Link 
                        href={`/listings/${item.id}`}
                        className="bg-[#34432B] hover:bg-[#1C1A16] text-[#F6F1E7] px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm hover:shadow-md cursor-pointer group/btn"
                      >
                        <span>Inspect Produce</span>
                        <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover/btn:translate-x-0.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="px-6 py-6 border-t border-[#6B6459]/10 bg-white/20 text-center">
        <span className="text-[10px] text-[#6B6459]">© 2026 AgriConnect. Quality score badges are computed by visual pixels and are advisory.</span>
      </footer>
    </div>
  );
}
