'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Mic,
  MicOff,
  AlertTriangle,
  CheckCircle,
  ShieldAlert,
  Loader2,
  Sparkles,
  Camera,
  RefreshCw,
  Check,
  ChevronDown,
  Cpu,
  X,
  Video,
  Upload
} from 'lucide-react';

interface ISpeechRecognitionResult {
  [index: number]: { transcript: string };
}
interface ISpeechRecognitionResultList {
  [index: number]: ISpeechRecognitionResult;
  length: number;
}
interface ISpeechRecognitionEvent {
  results: ISpeechRecognitionResultList;
}
interface ISpeechRecognitionErrorEvent {
  error: string;
  message?: string;
}
interface ISpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onerror: ((event: ISpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onresult: ((event: ISpeechRecognitionEvent) => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechRecognitionConstructor = new () => ISpeechRecognitionInstance;

function generateCaptureFilename(): string {
  return `camera_photo_${Date.now()}.jpg`;
}

export default function NewListingPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  // Step state: 1 = Basic Info / Voice, 2 = Quality Scan, 3 = Pricing / Publish
  const [step, setStep] = useState(1);

  // Form Fields
  const [cropName, setCropName] = useState('Tomatoes');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('kg');
  const [askingPrice, setAskingPrice] = useState('');
  
  // Voice Input States
  const [isListening, setIsListening] = useState(false);
  const [voiceText, setVoiceText] = useState('');
  const recognitionRef = useRef<ISpeechRecognitionInstance | null>(null);

  // CropVision States
  const [imageFile, setImageFile] = useState<string>('');
  const [imageName, setImageName] = useState('');
  const [scanning, setScanning] = useState(false);
  const [qualityGrade, setQualityGrade] = useState('A');
  const [qualityConfidence, setQualityConfidence] = useState(94.2);
  const [defectsDetected, setDefectsDetected] = useState<string[]>([]);

  // Fair-Price Advisor States
  const [marketPriceLow, setMarketPriceLow] = useState(28.0);
  const [marketPriceHigh, setMarketPriceHigh] = useState(34.0);
  const [marketPriceAvg, setMarketPriceAvg] = useState(30.7);
  const [fetchingPriceRange, setFetchingPriceRange] = useState(false);
  const [modelSource, setModelSource] = useState<'ml_service' | 'db_fallback'>('ml_service');
  const [modelName, setModelName] = useState<string>('LGBMRegressor (APMC Mandi Predictor)');
  const [visionEngine, setVisionEngine] = useState<string>('');
  const [defectPixelPct, setDefectPixelPct] = useState<number | null>(null);

  // Camera Modal States
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Submission States
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState('');

  const triggerVoiceParse = async (textToParse: string) => {
    try {
      const res = await fetch('/api/voice-parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToParse }),
      });
      const data = await res.json();

      if (res.ok && data) {
        if (data.cropName) setCropName(data.cropName);
        if (data.quantity) setQuantity(data.quantity);
        if (data.unit) setUnit(data.unit);
        if (data.askingPrice) setAskingPrice(data.askingPrice);
      }
    } catch (err) {
      console.error('Voice parse API failed:', err);
    }
  };

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user && user.role !== 'FARMER') {
      router.push('/buyer/dashboard');
    }
  }, [user, authLoading, router]);

  // Initialize Speech Recognition using ref to prevent re-render cascades
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as unknown as {
        SpeechRecognition?: SpeechRecognitionConstructor;
        webkitSpeechRecognition?: SpeechRecognitionConstructor;
      }).SpeechRecognition ||
      (window as unknown as {
        SpeechRecognition?: SpeechRecognitionConstructor;
        webkitSpeechRecognition?: SpeechRecognitionConstructor;
      }).webkitSpeechRecognition;

      if (SpeechRecognition) {
        const rec = new SpeechRecognition();
        rec.continuous = false;
        rec.interimResults = false;
        rec.lang = 'en-IN'; // set language to English (Indian) or Hindi

        rec.onstart = () => {
          setIsListening(true);
          setVoiceText('Listening for your voice...');
        };

        rec.onerror = (e: ISpeechRecognitionErrorEvent) => {
          console.error('Speech recognition error:', e);
          setIsListening(false);
          setVoiceText('Voice input failed. Try using a demo script below or typing.');
        };

        rec.onend = () => {
          setIsListening(false);
        };

        rec.onresult = async (event: ISpeechRecognitionEvent) => {
          const transcript = event.results[0][0].transcript;
          setVoiceText(transcript);
          await triggerVoiceParse(transcript);
        };

        recognitionRef.current = rec;
      }
    }
  }, []);

  // Fetch Fair-Price ranges whenever crop or district changes
  useEffect(() => {
    if (!user || !cropName) return;

    const district = user.district;

    async function fetchPricingRange() {
      setFetchingPriceRange(true);
      try {
        const res = await fetch(`/api/predict?crop=${cropName}&district=${district}`);
        const data = await res.json();
        if (res.ok) {
          setMarketPriceLow(data.low);
          setMarketPriceHigh(data.high);
          setMarketPriceAvg(data.avg);
          if (data.modelSource) setModelSource(data.modelSource);
          if (data.modelName) setModelName(data.modelName);
        }
      } catch (err) {
        console.error('Failed to fetch price advisory:', err);
      } finally {
        setFetchingPriceRange(false);
      }
    }

    fetchPricingRange();
  }, [cropName, user]);

  const toggleListening = () => {
    const recognition = recognitionRef.current;
    if (!recognition) {
      alert('Speech recognition is not supported in this browser. Please use Chrome/Safari or select one of the demo scripts below.');
      return;
    }

    if (isListening) {
      recognition.stop();
    } else {
      recognition.start();
    }
  };

  // Start live laptop or mobile camera
  const startCamera = async () => {
    setCameraError('');
    setIsCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err: unknown) {
      console.error('Camera access error:', err);
      setCameraError('Unable to access device camera. Please check camera permissions in your browser.');
    }
  };

  // Stop camera stream
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraOpen(false);
  };

  // Capture still photo from camera video stream
  const capturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const b64 = canvas.toDataURL('image/jpeg', 0.9);
    stopCamera();

    const timestampName = generateCaptureFilename();
    setImageName(timestampName);
    setImageFile(b64);
    analyzeImage(timestampName, b64);
  };

  // Core image diagnostic analyzer
  const analyzeImage = async (name: string, b64: string) => {
    setScanning(true);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: name, imageBase64: b64 }),
      });
      const data = await res.json();

      if (res.ok) {
        setQualityGrade(data.grade);
        setQualityConfidence(data.confidencePercent);
        setDefectsDetected(data.defectsDetected || []);
        if (data.metrics?.visionEngine) setVisionEngine(data.metrics.visionEngine);
        if (data.metrics?.totalBlemishPercentage !== undefined) {
          setDefectPixelPct(data.metrics.totalBlemishPercentage);
        }
      }
    } catch (err) {
      console.error('CropVision analysis error:', err);
    } finally {
      setTimeout(() => {
        setScanning(false);
      }, 600);
    }
  };

  // Handle Photo selection from file picker with client-side compression
  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageName(file.name);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const rawB64 = reader.result as string;
      const img = new window.Image();
      img.onload = () => {
        const maxDim = 1024;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const scale = maxDim / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        const compressed = ctx ? (ctx.drawImage(img, 0, 0, width, height), canvas.toDataURL('image/jpeg', 0.82)) : rawB64;
        setImageFile(compressed);
        analyzeImage(file.name, compressed);
      };
      img.onerror = () => {
        setImageFile(rawB64);
        analyzeImage(file.name, rawB64);
      };
      img.src = rawB64;
    };
    reader.readAsDataURL(file);
  };

  const handlePublish = async () => {
    if (!user) return;
    setError('');
    setPublishing(true);

    try {
      let finalImageUrl = imageFile;

      // Save real photo to disk if base64 data URL
      if (imageFile && imageFile.startsWith('data:')) {
        const upRes = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64: imageFile }),
        });
        const upData = await upRes.json();
        if (!upRes.ok) {
          setError(upData.error || 'Image upload failed. Please use a smaller JPG/PNG image (max 5MB).');
          setPublishing(false);
          return;
        }
        if (upData.url) finalImageUrl = upData.url;
      }

      if (!finalImageUrl) {
        finalImageUrl = '/images/mock-placeholder.jpg';
      }

      const res = await fetch('/api/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          farmerId: user.id,
          cropName,
          quantity: parseFloat(quantity),
          unit,
          askingPricePerUnit: parseFloat(askingPrice),
          qualityGrade,
          qualityConfidence,
          marketPriceLow,
          marketPriceHigh,
          imageUrls: finalImageUrl,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        router.push('/farmer/dashboard');
      } else {
        setError(data.error || 'Failed to publish listing.');
      }
    } catch {
      setError('Network error. Failed to publish crop.');
    } finally {
      setPublishing(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-organic-canvas flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#C9962C] animate-spin" />
      </div>
    );
  }

  // Calculate pricing alerts
  const numericPrice = parseFloat(askingPrice) || 0;
  const isPriceTooHigh = numericPrice > marketPriceHigh * 1.15;
  const isPriceTooLow = numericPrice > 0 && numericPrice < marketPriceLow * 0.85;

  return (
    <div className="min-h-screen bg-organic-canvas text-[#1C1A16] flex flex-col justify-between selection:bg-[#C9962C]/20 selection:text-[#C9962C] relative overflow-x-hidden">
      {/* 1. Agrarian Farm Scene Background with Radial Vignette */}
      <div 
        className="fixed inset-0 pointer-events-none -z-20 bg-cover bg-center bg-no-repeat opacity-[0.16]"
        style={{ backgroundImage: `url('/images/hero-field.jpg')` }}
      />
      <div 
        className="fixed inset-0 pointer-events-none -z-10 bg-[radial-gradient(circle_at_center,transparent_30%,rgba(28,26,22,0.55)_100%)]" 
      />

      {/* Ambient Glow Orbs for visual depth */}
      <div className="fixed top-12 left-1/4 w-[500px] h-[500px] bg-[#C9962C]/10 rounded-full blur-[110px] pointer-events-none -z-10" />
      <div className="fixed bottom-20 right-1/4 w-[550px] h-[550px] bg-[#34432B]/10 rounded-full blur-[120px] pointer-events-none -z-10" />

      {/* Header */}
      <header className="px-6 py-4 border-b border-[#6B6459]/15 bg-white/70 backdrop-blur-md flex items-center justify-between sticky top-0 z-40">
        <Link href="/farmer/dashboard" className="flex items-center gap-2 text-sm text-[#6B6459] hover:text-[#1C1A16] transition-colors font-medium group">
          <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5 text-[#34432B]" />
          <span>Back to Dashboard</span>
        </Link>
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-mono text-xs uppercase tracking-widest text-[#34432B] font-semibold bg-[#34432B]/10 px-3 py-1 rounded-full border border-[#34432B]/20">
            Farmer Listing Studio
          </span>
        </div>
      </header>

      {/* Main Wizard */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-6 md:py-8">
        {/* Page Title & Breadcrumb context */}
        <div className="text-center mb-5">
          <span className="font-mono text-[11px] text-[#C9962C] uppercase tracking-widest font-bold block mb-1">
            STEP {step} OF 3 — DIGITAL HARVEST ONBOARDING
          </span>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-[#1C1A16]">
            {step === 1 && 'Describe Your Harvest'}
            {step === 2 && 'CropVision Quality Diagnostics'}
            {step === 3 && 'Market Benchmark & Publish'}
          </h1>
        </div>

        {/* 3. Redesigned Dynamic Stepper Progress Indicator */}
        <div className="mb-6 bg-white/65 backdrop-blur-md rounded-2xl p-3 border border-[#6B6459]/15 shadow-sm">
          <div className="flex items-center justify-between relative px-2 sm:px-6">
            {/* Step 1 Circle */}
            <div className="flex flex-col items-center relative z-10">
              <div 
                className={`h-9 w-9 rounded-full flex items-center justify-center font-mono text-xs transition-all ${
                  step > 1 
                    ? 'bg-[#34432B] text-white shadow-sm ring-2 ring-[#34432B]/30' 
                    : step === 1 
                    ? 'bg-[#C9962C] text-[#1C1A16] font-bold ring-4 ring-[#C9962C]/30 shadow-lg shadow-[#C9962C]/30 scale-110' 
                    : 'bg-white/80 text-[#6B6459] border border-[#6B6459]/30'
                }`}
              >
                {step > 1 ? <Check className="w-4 h-4 text-white" /> : '1'}
              </div>
              <span className={`text-[11px] font-mono mt-1.5 transition-colors ${
                step === 1 ? 'text-[#1C1A16] font-bold' : step > 1 ? 'text-[#34432B] font-medium' : 'text-[#6B6459]/70'
              }`}>
                Harvest Details
              </span>
            </div>

            {/* Connecting Line 1-2 */}
            <div className="flex-1 h-[3px] mx-2 -mt-5 bg-[#6B6459]/20 relative overflow-hidden rounded-full">
              <div 
                className="h-full bg-gradient-to-r from-[#C9962C] to-[#34432B] transition-all duration-500 rounded-full"
                style={{ width: step >= 2 ? '100%' : '0%' }}
              />
            </div>

            {/* Step 2 Circle */}
            <div className="flex flex-col items-center relative z-10">
              <div 
                className={`h-9 w-9 rounded-full flex items-center justify-center font-mono text-xs transition-all ${
                  step > 2 
                    ? 'bg-[#34432B] text-white shadow-sm ring-2 ring-[#34432B]/30' 
                    : step === 2 
                    ? 'bg-[#C9962C] text-[#1C1A16] font-bold ring-4 ring-[#C9962C]/30 shadow-lg shadow-[#C9962C]/30 scale-110' 
                    : 'bg-white/80 text-[#6B6459] border border-[#6B6459]/30'
                }`}
              >
                {step > 2 ? <Check className="w-4 h-4 text-white" /> : '2'}
              </div>
              <span className={`text-[11px] font-mono mt-1.5 transition-colors ${
                step === 2 ? 'text-[#1C1A16] font-bold' : step > 2 ? 'text-[#34432B] font-medium' : 'text-[#6B6459]/70'
              }`}>
                Quality (AI Scan)
              </span>
            </div>

            {/* Connecting Line 2-3 */}
            <div className="flex-1 h-[3px] mx-2 -mt-5 bg-[#6B6459]/20 relative overflow-hidden rounded-full">
              <div 
                className="h-full bg-gradient-to-r from-[#34432B] to-[#C9962C] transition-all duration-500 rounded-full"
                style={{ width: step >= 3 ? '100%' : '0%' }}
              />
            </div>

            {/* Step 3 Circle */}
            <div className="flex flex-col items-center relative z-10">
              <div 
                className={`h-9 w-9 rounded-full flex items-center justify-center font-mono text-xs transition-all ${
                  step === 3 
                    ? 'bg-[#C9962C] text-[#1C1A16] font-bold ring-4 ring-[#C9962C]/30 shadow-lg shadow-[#C9962C]/30 scale-110' 
                    : 'bg-white/80 text-[#6B6459] border border-[#6B6459]/30'
                }`}
              >
                3
              </div>
              <span className={`text-[11px] font-mono mt-1.5 transition-colors ${
                step === 3 ? 'text-[#1C1A16] font-bold' : 'text-[#6B6459]/70'
              }`}>
                Price &amp; Publish
              </span>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-5 p-4 bg-[#8B5E3C]/15 border border-[#8B5E3C]/40 text-[#8B5E3C] text-xs rounded-xl flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 text-[#8B5E3C]" />
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1: Harvest Details & Voice Input */}
        {step === 1 && (
          <div className="bg-white/85 backdrop-blur-xl rounded-3xl p-6 sm:p-8 md:p-9 border border-[#C9962C]/30 shadow-[0_20px_50px_-15px_rgba(28,26,22,0.14)] relative overflow-hidden space-y-5">
            {/* Top gold accent line */}
            <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-[#C9962C] via-[#E2C37E] to-[#C9962C]" />

            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C9962C]/15 border border-[#C9962C]/30 text-[#8B5E3C] font-mono text-[10px] uppercase tracking-wider mb-2 font-semibold">
                <Sparkles className="w-3 h-3 text-[#C9962C]" />
                <span>VOICE-POWERED SOURCING NLP</span>
              </div>
              <h2 className="font-serif text-2xl font-bold tracking-tight text-[#1C1A16]">
                Hands-free crop listing
              </h2>
              <p className="text-xs text-[#6B6459] mt-1 leading-relaxed">
                Click the microphone to speak naturally in Hindi or English (e.g. <em>&quot;I have 500 kg fresh tomatoes for 32 rupees&quot;</em>), or enter harvest details below.
              </p>
            </div>

            {/* 4. Redesigned Mic / Voice Input Block with Concentric Pulse & Waveform */}
            <div className="p-5 bg-gradient-to-b from-[#F6F1E7]/90 to-[#F6F1E7]/50 rounded-2xl border border-[#6B6459]/20 flex flex-col items-center justify-center text-center gap-3.5 relative overflow-hidden shadow-xs">
              
              {/* Pulsing Ring Container around Mic */}
              <div className="relative flex items-center justify-center my-1">
                {isListening && (
                  <>
                    <span className="absolute inline-flex h-24 w-24 rounded-full bg-[#34432B] opacity-25 animate-ping" />
                    <span className="absolute inline-flex h-20 w-20 rounded-full bg-[#C9962C] opacity-35 animate-pulse" />
                  </>
                )}
                <button
                  type="button"
                  onClick={toggleListening}
                  className={`relative z-10 h-16 w-16 rounded-full flex items-center justify-center cursor-pointer transition-all shadow-md active:scale-95 ${
                    isListening 
                      ? 'bg-[#34432B] text-white ring-4 ring-[#34432B]/30 scale-105' 
                      : 'bg-[#C9962C] hover:bg-[#E2C37E] text-[#1C1A16] hover:scale-105 hover:shadow-lg hover:shadow-[#C9962C]/25'
                  }`}
                  title={isListening ? "Stop listening" : "Start speaking"}
                >
                  {isListening ? <MicOff className="w-7 h-7 text-white" /> : <Mic className="w-7 h-7" />}
                </button>
              </div>

              {/* Status / Equalizer Bar */}
              <div className="space-y-1.5 flex flex-col items-center">
                {isListening ? (
                  <div className="flex items-center gap-1.5 h-6 px-3.5 py-1 bg-[#34432B]/10 rounded-full border border-[#34432B]/20">
                    <span className="w-1 bg-[#34432B] rounded-full animate-[bounce_0.8s_infinite_100ms] h-3.5" />
                    <span className="w-1 bg-[#C9962C] rounded-full animate-[bounce_0.8s_infinite_250ms] h-5" />
                    <span className="w-1 bg-[#34432B] rounded-full animate-[bounce_0.8s_infinite_180ms] h-4" />
                    <span className="w-1 bg-[#C9962C] rounded-full animate-[bounce_0.8s_infinite_320ms] h-5.5" />
                    <span className="w-1 bg-[#34432B] rounded-full animate-[bounce_0.8s_infinite_140ms] h-3.5" />
                    <span className="text-[11px] font-mono text-[#34432B] font-bold ml-1">Live Audio Transcribing...</span>
                  </div>
                ) : (
                  <p className="text-xs font-mono font-bold text-[#1C1A16] uppercase tracking-wider">
                    Click Mic to Speak
                  </p>
                )}

                <p className="text-xs text-[#6B6459] max-w-md italic bg-white/60 px-4 py-2 rounded-xl border border-[#6B6459]/10 shadow-2xs mt-1">
                  {voiceText ? `“${voiceText}”` : '"I want to sell 600 kilograms of onions for 24 rupees per kg."'}
                </p>
              </div>

              <div className="w-full pt-2 mt-1 border-t border-[#6B6459]/15 text-center">
                <span className="text-[11px] text-[#6B6459] font-medium">
                  Tip: Speak naturally in English or Hindi (e.g. crop name, quantity, and your asking price).
                </span>
              </div>
            </div>

            {/* 5. Custom Styled Inputs & Dropdowns with Tightened Spacing */}
            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between border-b border-[#6B6459]/15 pb-2">
                <h3 className="font-mono text-xs uppercase tracking-wider text-[#34432B] font-bold flex items-center gap-1.5">
                  <CheckCircle className="w-3.5 h-3.5 text-[#C9962C]" />
                  <span>Verify Extracted Fields</span>
                </h3>
                <span className="text-[10px] font-mono text-[#6B6459]">Review &amp; adjust values</span>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#1C1A16] font-semibold mb-1.5">
                  Crop Variety
                </label>
                <div className="relative">
                  <select
                    value={cropName}
                    onChange={(e) => setCropName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white/95 border border-[#6B6459]/30 rounded-xl text-sm text-[#1C1A16] font-medium appearance-none pr-10 focus:outline-none focus:border-[#C9962C] focus:ring-3 focus:ring-[#C9962C]/20 transition-all shadow-2xs cursor-pointer"
                  >
                    <option value="Tomatoes">Tomatoes (टमाटर)</option>
                    <option value="Wheat">Wheat (गेहूं)</option>
                    <option value="Potatoes">Potatoes (आलू)</option>
                    <option value="Onions">Onions (प्याज़)</option>
                    <option value="Rice">Rice (चावल)</option>
                  </select>
                  <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B6459] pointer-events-none" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[#1C1A16] font-semibold mb-1.5">
                    Available Quantity
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 500"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white/95 border border-[#6B6459]/30 rounded-xl text-sm text-[#1C1A16] font-mono font-semibold placeholder-[#6B6459]/50 focus:outline-none focus:border-[#C9962C] focus:ring-3 focus:ring-[#C9962C]/20 transition-all shadow-2xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[#1C1A16] font-semibold mb-1.5">
                    Measurement Unit
                  </label>
                  <div className="relative">
                    <select
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white/95 border border-[#6B6459]/30 rounded-xl text-sm text-[#1C1A16] font-medium appearance-none pr-10 focus:outline-none focus:border-[#C9962C] focus:ring-3 focus:ring-[#C9962C]/20 transition-all shadow-2xs cursor-pointer"
                    >
                      <option value="kg">kg (Kilograms)</option>
                      <option value="quintals">quintals (100 kg)</option>
                      <option value="tons">tons (1000 kg)</option>
                      <option value="bags">bags (standard)</option>
                    </select>
                    <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B6459] pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-3 border-t border-[#6B6459]/15 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  if (!quantity || isNaN(parseFloat(quantity)) || parseFloat(quantity) <= 0) {
                    alert('Please enter a valid positive harvest quantity.');
                    return;
                  }
                  setStep(2);
                }}
                className="bg-[#34432B] hover:bg-[#273320] text-white px-6 py-3 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer shadow-md hover:shadow-lg hover:-translate-y-0.5"
              >
                <span>Continue to Step 2: Quality Scan</span>
                <ArrowLeft className="w-4 h-4 rotate-180" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: CropVision Visual Quality Diagnostics */}
        {step === 2 && (
          <div className="bg-white/85 backdrop-blur-xl rounded-3xl p-6 sm:p-8 md:p-9 border border-[#C9962C]/30 shadow-[0_20px_50px_-15px_rgba(28,26,22,0.14)] relative overflow-hidden space-y-5">
            {/* Top gold accent line */}
            <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-[#C9962C] via-[#E2C37E] to-[#C9962C]" />

            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#34432B]/10 border border-[#34432B]/20 text-[#34432B] font-mono text-[10px] uppercase tracking-wider mb-2 font-semibold">
                <Camera className="w-3 h-3 text-[#C9962C]" />
                <span>MODULE I — CROPVISION COMPUTER VISION</span>
              </div>
              <h2 className="font-serif text-2xl font-bold tracking-tight text-[#1C1A16]">
                Visual Quality Inspection
              </h2>
              <p className="text-xs text-[#6B6459] mt-1 leading-relaxed">
                Upload 1–3 crop photos. CropVision scans skin texture, surface discoloration, and shapes to compute an advisory quality grade before listing.
              </p>
            </div>

            {/* Photo Selection Area with Live Camera & File Upload */}
            <div className="space-y-4">
              <div className="border-2 border-dashed border-[#C9962C]/40 hover:border-[#C9962C] transition-colors rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-3 bg-[#F6F1E7]/40 relative">
                {imageFile ? (
                  <div className="space-y-3 w-full max-w-sm mx-auto">
                    <div className="relative rounded-xl overflow-hidden border border-[#6B6459]/20 shadow-md">
                      <img 
                        src={imageFile} 
                        alt="Crop upload preview" 
                        className="h-44 w-full object-cover"
                      />
                      <div className="absolute bottom-2 left-2 right-2 bg-black/60 backdrop-blur-xs px-3 py-1.5 rounded-lg text-white flex items-center justify-between text-xs">
                        <span className="truncate max-w-[150px] font-mono text-[11px]">{imageName}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={startCamera}
                            className="text-[#C9962C] hover:underline font-semibold cursor-pointer text-xs flex items-center gap-1"
                          >
                            <Camera className="w-3.5 h-3.5" /> Retake
                          </button>
                          <label className="text-[#C9962C] hover:underline font-semibold cursor-pointer text-xs flex items-center gap-1">
                            <Upload className="w-3.5 h-3.5" /> Change
                            <input type="file" accept="image/*" onChange={handlePhotoSelect} className="hidden" />
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="h-14 w-14 bg-[#C9962C]/15 rounded-2xl flex items-center justify-center text-[#C9962C] shadow-2xs border border-[#C9962C]/30">
                      <Camera className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-[#1C1A16]">Scan or Photograph Crop</p>
                      <p className="text-[11px] text-[#6B6459]">Use your laptop/phone camera or upload a picture from your device.</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3 mt-1">
                      <button
                        type="button"
                        onClick={startCamera}
                        className="bg-[#1C1A16] hover:bg-[#34432B] text-[#F6F1E7] text-xs px-4 py-2.5 rounded-xl font-semibold transition-all cursor-pointer shadow-sm hover:shadow-md flex items-center gap-2"
                      >
                        <Camera className="w-4 h-4 text-[#C9962C]" />
                        <span>Take Photo with Camera</span>
                      </button>

                      <label className="bg-white hover:bg-[#F6F1E7] text-[#1C1A16] border border-[#6B6459]/30 text-xs px-4 py-2.5 rounded-xl font-semibold transition-all cursor-pointer shadow-sm hover:shadow-md flex items-center gap-2">
                        <Upload className="w-4 h-4 text-[#34432B]" />
                        <span>Upload from Device</span>
                        <input type="file" accept="image/*" onChange={handlePhotoSelect} className="hidden" />
                      </label>
                    </div>
                  </>
                )}
              </div>

              {/* Live Camera Modal */}
              {isCameraOpen && (
                <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
                  <div className="bg-[#FAF7F2] rounded-2xl max-w-lg w-full p-5 border border-[#C9962C]/40 shadow-2xl relative space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-[#6B6459]/15">
                      <div className="flex items-center gap-2">
                        <Video className="w-4 h-4 text-[#C9962C]" />
                        <h3 className="font-bold text-sm text-[#1C1A16]">Live Crop Camera Capture</h3>
                      </div>
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="text-[#6B6459] hover:text-[#1C1A16] p-1 rounded-lg hover:bg-black/5"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    {cameraError ? (
                      <div className="p-4 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200">
                        {cameraError}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="relative rounded-xl overflow-hidden bg-black aspect-video flex items-center justify-center shadow-inner">
                          <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            muted
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-4 border border-white/30 rounded-xl pointer-events-none flex items-center justify-center">
                            <span className="text-[10px] text-white/70 bg-black/50 px-2 py-0.5 rounded font-mono">
                              Center produce here
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-center gap-3 pt-2">
                          <button
                            type="button"
                            onClick={capturePhoto}
                            className="bg-[#34432B] hover:bg-[#1C1A16] text-white px-6 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-md cursor-pointer transition-all hover:scale-105"
                          >
                            <Camera className="w-4 h-4 text-[#C9962C]" />
                            <span>Capture Photo</span>
                          </button>
                          <button
                            type="button"
                            onClick={stopCamera}
                            className="px-4 py-2.5 text-xs text-[#6B6459] hover:text-[#1C1A16] font-medium"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Visual Scanning Animation Banner */}
            {scanning && (
              <div className="p-4 bg-gradient-to-r from-[#F6F1E7] to-[#F6F1E7]/80 rounded-2xl border border-[#C9962C]/40 flex items-center justify-center gap-3.5 shadow-sm">
                <RefreshCw className="w-5 h-5 text-[#C9962C] animate-spin" />
                <div>
                  <p className="text-xs font-bold text-[#1C1A16] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#C9962C] animate-pulse" />
                    <span>CropVision Neural Scanner Running Diagnostics...</span>
                  </p>
                  <p className="text-[11px] text-[#6B6459] mt-0.5">Analyzing skin blemishes, surface scars, and color uniformity.</p>
                </div>
              </div>
            )}

            {/* Quality Grade Result Card */}
            {imageFile && !scanning && (
              <div className="p-5 bg-[#F6F1E7]/80 rounded-2xl border border-[#6B6459]/20 space-y-4 relative overflow-hidden shadow-xs">
                <div className="absolute top-0 right-0 bg-[#C9962C] text-[#1C1A16] font-mono text-[9px] uppercase px-3 py-1 rounded-bl-xl font-bold tracking-wider">
                  Verified Scan
                </div>

                <div className="flex items-center gap-4">
                  <div className={`h-16 w-16 text-white font-mono text-3xl font-bold rounded-2xl flex items-center justify-center shadow-md ${
                    qualityGrade === 'A' ? 'bg-[#34432B]' : qualityGrade === 'B' ? 'bg-[#C9962C] text-[#1C1A16]' : 'bg-[#8B5E3C]'
                  }`}>
                    {qualityGrade}
                  </div>
                  <div>
                    <h4 className="font-serif text-xl font-bold text-[#1C1A16]">
                       Assigned Quality: Grade {qualityGrade}
                    </h4>
                    <p className="text-xs text-[#6B6459] font-mono mt-0.5 flex items-center gap-2">
                      <span>Visual Confidence: <strong>{qualityConfidence}%</strong></span>
                      <span className="text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded text-[10px] font-bold">Passed</span>
                    </p>
                    {visionEngine && (
                      <p className="text-[10px] font-mono text-[#34432B] mt-1 flex items-center gap-1.5 font-semibold">
                        <Cpu className="w-3 h-3 text-[#C9962C]" />
                        <span>{visionEngine}</span>
                        {defectPixelPct !== null && (
                          <span className="bg-[#34432B]/10 px-1.5 py-0.5 rounded text-[#34432B]">
                            Defect: {defectPixelPct}%
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-[#6B6459]/15">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#6B6459] block mb-1.5 font-bold">
                    Visual Anomalies &amp; Skin Condition:
                  </span>
                  {defectsDetected.length === 0 ? (
                    <p className="text-xs text-[#34432B] font-semibold flex items-center gap-1.5">
                      <CheckCircle className="w-4 h-4 text-emerald-600" />
                      <span>Zero surface blemishes detected. Premium export-grade visual standard.</span>
                    </p>
                  ) : (
                    <ul className="text-xs text-[#8B5E3C] font-medium space-y-1 pl-4 list-disc">
                      {defectsDetected.map((defect, i) => (
                        <li key={i}>{defect}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <p className="text-[10px] text-[#6B6459] italic flex items-center gap-1.5 border-t border-[#6B6459]/15 pt-2.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#C9962C] shrink-0" />
                  <span>Advisory note: Visual diagnostics assist initial B2B matching and do not substitute standard physical inspection.</span>
                </p>
              </div>
            )}

            {/* Bottom Actions */}
            <div className="pt-3 border-t border-[#6B6459]/15 flex justify-between gap-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="border border-[#6B6459]/40 hover:border-[#1C1A16] px-5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer hover:bg-white/50"
              >
                Back to Details
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!imageFile) {
                    alert('Please select or upload a crop photograph before proceeding.');
                    return;
                  }
                  setStep(3);
                }}
                className="bg-[#34432B] hover:bg-[#273320] text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer shadow-md hover:shadow-lg hover:-translate-y-0.5"
              >
                <span>Continue to Step 3: Pricing</span>
                <ArrowLeft className="w-4 h-4 rotate-180" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Fair-Price Predictor & Publish */}
        {step === 3 && (
          <div className="bg-white/85 backdrop-blur-xl rounded-3xl p-6 sm:p-8 md:p-9 border border-[#C9962C]/30 shadow-[0_20px_50px_-15px_rgba(28,26,22,0.14)] relative overflow-hidden space-y-5">
            {/* Top gold accent line */}
            <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-[#C9962C] via-[#E2C37E] to-[#C9962C]" />

            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C9962C]/15 border border-[#C9962C]/30 text-[#8B5E3C] font-mono text-[10px] uppercase tracking-wider mb-2 font-semibold">
                <Sparkles className="w-3 h-3 text-[#C9962C]" />
                <span>MODULE III — FAIR-PRICE BENCHMARK ADVISOR</span>
              </div>
              <h2 className="font-serif text-2xl font-bold tracking-tight text-[#1C1A16]">
                Market Benchmarking &amp; Pricing
              </h2>
              <p className="text-xs text-[#6B6459] mt-1 leading-relaxed">
                Set your asking rate per unit. Our regional price predictor benchmarks your rate against weighted moving averages for {user.district} district.
              </p>
            </div>

            {/* Price input field with custom gold rupee styling */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#1C1A16] font-semibold mb-1.5">
                  Your Asking Rate (₹ per {unit})
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#C9962C] font-serif font-bold text-lg pointer-events-none">
                    ₹
                  </span>
                  <input
                    type="number"
                    placeholder="Enter rate (e.g. 32)"
                    value={askingPrice}
                    onChange={(e) => setAskingPrice(e.target.value)}
                    className="w-full pl-9 pr-16 py-3 bg-white/95 border border-[#6B6459]/30 rounded-xl text-base text-[#1C1A16] font-mono font-bold placeholder-[#6B6459]/50 focus:outline-none focus:border-[#C9962C] focus:ring-3 focus:ring-[#C9962C]/20 transition-all shadow-2xs"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-mono text-[#6B6459] font-medium bg-[#F6F1E7] px-2 py-0.5 rounded border border-[#6B6459]/20">
                    /{unit}
                  </span>
                </div>
              </div>

              {/* Dynamic Fair-Price Advisory Box */}
              {fetchingPriceRange ? (
                <div className="p-4 bg-[#F6F1E7]/70 rounded-2xl flex items-center gap-2 border border-[#6B6459]/20">
                  <Loader2 className="w-4 h-4 text-[#C9962C] animate-spin" />
                  <span className="text-xs text-[#6B6459] font-mono">Querying historical mandi price index for {user.district}...</span>
                </div>
              ) : (
                <div className="p-5 bg-gradient-to-br from-[#F6F1E7] to-[#F6F1E7]/70 rounded-2xl border border-[#6B6459]/20 space-y-3.5 relative overflow-hidden shadow-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-[#6B6459] font-bold block">
                          {user.district} District Fair-Price Index ({cropName})
                        </span>
                        {modelSource === 'ml_service' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 text-[9px] font-mono font-bold">
                            <Sparkles className="w-2.5 h-2.5 text-emerald-600" />
                            <span>Live ML: {modelName}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-800 text-[9px] font-mono font-bold">
                            <span>DB Moving Avg</span>
                          </span>
                        )}
                      </div>
                      <div className="flex items-baseline gap-2 mt-1">
                        <p className="font-mono text-2xl font-bold text-[#34432B]">
                          ₹{marketPriceLow} – ₹{marketPriceHigh}
                        </p>
                        <span className="text-xs font-mono text-[#6B6459]">/ {unit}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-[#6B6459] block">Model Avg</span>
                      <span className="text-sm font-mono font-bold text-[#1C1A16]">₹{marketPriceAvg}</span>
                    </div>
                  </div>

                  {/* Advisory Alert Banners */}
                  {isPriceTooHigh && (
                    <div className="p-3.5 bg-[#8B5E3C]/10 border border-[#8B5E3C]/35 rounded-xl text-xs text-[#8B5E3C] flex items-start gap-2.5">
                      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#8B5E3C]" />
                      <div className="leading-relaxed">
                        <strong className="block font-mono uppercase text-[10px]">Price Advisory Alert:</strong>
                        Your rate (₹{askingPrice}) is above the upper market average bound (₹{marketPriceHigh}). Institutional buyers often prioritize market-aligned lots, though you may still proceed.
                      </div>
                    </div>
                  )}

                  {isPriceTooLow && (
                    <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-900 flex items-start gap-2.5">
                      <CheckCircle className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
                      <div className="leading-relaxed">
                        <strong className="block font-mono uppercase text-[10px]">Competitive Rate:</strong>
                        Your rate is competitive and lower than prevailing wholesale benchmarks. Ensure this matches your harvest grade.
                      </div>
                    </div>
                  )}

                  {!isPriceTooHigh && !isPriceTooLow && numericPrice > 0 && (
                    <div className="p-3.5 bg-[#34432B]/10 border border-[#34432B]/30 rounded-xl text-xs text-[#34432B] flex items-start gap-2.5">
                      <CheckCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#34432B]" />
                      <div className="leading-relaxed">
                        <strong className="block font-mono uppercase text-[10px]">Optimal Market Alignment:</strong>
                        Your asking rate sits comfortably within current regional wholesale trading boundaries.
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Premium Dark Listing Preview Card */}
            <div className="pt-2 border-t border-[#6B6459]/15">
              <h3 className="font-mono text-xs uppercase tracking-wider text-[#34432B] font-bold mb-2.5">
                Summary Preview Before Publication
              </h3>
              <div className="glass-card-dark text-[#F6F1E7] rounded-2xl p-5 border border-white/10 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center shadow-lg">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-serif text-xl font-bold text-white">{cropName}</h4>
                    <span className="text-[10px] font-mono bg-[#34432B] text-white px-2 py-0.5 rounded-full border border-white/20">
                      Grade {qualityGrade} ({qualityConfidence}%)
                    </span>
                  </div>
                  <p className="text-xs text-[#F6F1E7]/70 font-mono">
                    Producer: {user.name} | {user.district}, {user.state}
                  </p>
                  <p className="text-sm font-mono font-bold text-[#C9962C] pt-1">
                    Asking: ₹{askingPrice || '0'} / {unit}
                  </p>
                </div>
                <div className="text-left sm:text-right bg-white/5 p-3 rounded-xl border border-white/5 w-full sm:w-auto">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#F6F1E7]/60 block">Lot Volume &amp; Value</span>
                  <p className="text-lg font-mono font-bold text-white">{quantity} {unit}</p>
                  <p className="text-xs font-mono text-[#C9962C]">
                    ≈ ₹{((parseFloat(quantity) || 0) * (parseFloat(askingPrice) || 0)).toLocaleString()} total
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-3 border-t border-[#6B6459]/15 flex justify-between gap-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="border border-[#6B6459]/40 hover:border-[#1C1A16] px-5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer hover:bg-white/50"
              >
                Back to Quality
              </button>
              <button
                type="button"
                onClick={handlePublish}
                disabled={publishing || !askingPrice || parseFloat(askingPrice) <= 0}
                className="bg-[#C9962C] hover:bg-[#E2C37E] text-[#1C1A16] px-7 py-3 rounded-xl text-sm font-bold transition-all flex items-center gap-2 cursor-pointer shadow-lg hover:shadow-[#C9962C]/25 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {publishing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#1C1A16]" />
                    <span>Publishing Harvest...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 text-[#1C1A16]" />
                    <span>Publish Crop Listing</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="px-6 py-4 border-t border-[#6B6459]/10 bg-white/40 backdrop-blur-sm text-center">
        <span className="text-[11px] text-[#6B6459] font-mono">
          © 2026 AgriConnect. Listing estimates are advisory and do not constitute contract guarantees.
        </span>
      </footer>
    </div>
  );
}

