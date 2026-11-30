'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  ArrowRight, 
  Globe2,
  CheckCircle,
  Mic,
  TrendingUp,
  Sparkles,
  Camera,
  Layers,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';

// i18n translation dictionary
const i18n = {
  en: {
    navAbout: "About the AI",
    navBrowse: "Browse Produce",
    navEnter: "Enter Portal",
    heroTag: "REDEFINING AGRICULTURAL TRADE",
    heroTitle: "Precision commerce, from the soil up.",
    heroSubtitle: "A premium B2B digital channel linking local farmers and commercial buyers. Built to complement existing Mandi and FPO infrastructures with total transparency.",
    ctaFarmer: "Farmer Portal",
    ctaBuyer: "Buyer Portal",
    ledgerTitle: "LIVE HARVEST LEDGER — RECORDED TRANSACTIONS",
    gradeIndexTitle: "The Quality Grade Index",
    gradeSpec: "SPECIFICATION MATRIX",
    gradeA: "Grade A — Premium Quality",
    gradeADesc: "Uniform skin color, zero surface blemishes, high skin firmness. 92%+ visual confidence score.",
    gradeB: "Grade B — Commercial Standard",
    gradeBDesc: "Minor surface defects, slight size variation, acceptable skin firmness. 82%-90% visual confidence score.",
    gradeC: "Grade C — Processing Grade",
    gradeCDesc: "Significant surface anomalies (>20%), size differences, soft skin spots. 70%-80% visual confidence score.",
    pillarTag1: "MODULE I — CROPVISION VISUAL DIAGNOSTICS",
    pillarTitle1: "Visual anomalies scanned instantly.",
    pillarDesc1: "Our custom computer vision models scan surface scarring, skin discoloration, and shape irregularities from a single photograph. Instantly generates an advisory visual quality grade before shipping.",
    pillarTag2: "MODULE II — VOICE-TO-MARKET SPEECH NLP",
    pillarTitle2: "List your harvests hands-free.",
    pillarDesc2: "Farmers can list crops naturally by speaking in Hindi, English, or regional dialects. The speech parsing model automatically extracts crop name, quantity, unit, and asking price in seconds.",
    pillarTag3: "MODULE III — FAIR-PRICE PREDICTOR ADVISOR",
    pillarTitle3: "Real-time pricing benchmarking.",
    pillarDesc3: "Benchmarked against regional hubs including Nashik, Karnal, Shimla, and Indore using LGBMRegressor with Conformalized Quantile Regression (CQR) intervals. Evaluates listings and provides real-time warnings on market price deviations.",
    footerDisclaimer: "AgriConnect is a complementary digital sourcing channel operating alongside state cooperatives and FPOs. Sourced crop transactions are subject to physical inspection and mutual direct contract agreements.",
    ctaSectionTitle: "Ready to streamline your agricultural sourcing?",
    ctaSectionDesc: "Join hundreds of commercial buyers and local FPOs transacting daily with verified diagnostics and pricing security.",
    ctaSectionBtn: "Get Started Now"
  },
  hi: {
    navAbout: "एआई के बारे में",
    navBrowse: "फसलें खोजें",
    navEnter: "पोर्टल में प्रवेश",
    heroTag: "कृषि व्यापार की नई परिभाषा",
    heroTitle: "सच्ची व्यावसायिकता, सीधे मिट्टी से।",
    heroSubtitle: "स्थानीय किसानों और वाणिज्यिक खरीदारों को जोड़ने वाला एक प्रीमियम डिजिटल चैनल। पारदर्शिता के साथ मौजूदा मंडी और FPO बुनियादी ढांचे के पूरक के रूप में निर्मित।",
    ctaFarmer: "किसान पोर्टल",
    ctaBuyer: "खरीदार पोर्टल",
    ledgerTitle: "लाइव हार्वेस्ट लेज़र — रिकॉर्ड किए गए सौदे",
    gradeIndexTitle: "गुणवत्ता ग्रेड सूचकांक",
    gradeSpec: "गुणवत्ता विवरण",
    gradeA: "ग्रेड ए — प्रीमियम गुणवत्ता",
    gradeADesc: "समान त्वचा का रंग, शून्य सतह के दाग, उच्च त्वचा दृढ़ता। 92%+ दृश्य आत्मविश्वास।",
    gradeB: "ग्रेड बी — व्यावसायिक मानक",
    gradeBDesc: "मामूली सतह दोष, थोड़ा आकार भिन्नता, स्वीकार्य त्वचा दृढ़ता। 82%-90% दृश्य आत्मविश्वास।",
    gradeC: "ग्रेड सी — प्रसंस्करण ग्रेड",
    gradeCDesc: "महत्वपूर्ण सतह विसंगतियां (>20%), आकार अंतर, नरम त्वचा के धब्बे। 70%-80% दृश्य आत्मविश्वास।",
    pillarTag1: "मॉड्यूल I — क्रॉपविज़न विज़ुअल डायग्नोस्टिक्स",
    pillarTitle1: "सतह की खामियों का तुरंत स्कैन।",
    pillarDesc1: "हमारा कंप्यूटर विज़न मॉडल तस्वीरों के माध्यम से सतह के घाव, त्वचा के मलिनकिरण और आकार की विसंगतियों को पहचानता है। शिपिंग से पहले तुरंत एक सलाहकार दृश्य गुणवत्ता ग्रेड प्रदान करता है।",
    pillarTag2: "मॉड्यूल II — वॉयस-टू-मार्केट स्पीच एनएलपी",
    pillarTitle2: "बिना हाथ लगाए अपनी फसल सूचीबद्ध करें।",
    pillarDesc2: "किसान हिंदी, अंग्रेजी या क्षेत्रीय बोलियों में बोलकर फसलों को सूचीबद्ध कर सकते हैं। स्पीच पार्सिंग मॉडल स्वचालित रूप से फसल का नाम, मात्रा, इकाई और कीमत निकाल लेता है।",
    pillarTag3: "मॉड्यूल III — फेयर-प्राइस प्रिडिक्टर एडवाइज़र",
    pillarTitle3: "रीयल-टाइम मूल्य बेंचमार्किंग।",
    pillarDesc3: "नासिक, करनाल और शिमला जैसे क्षेत्रीय केंद्रों के औसत मूल्यों पर आधारित। बाजार मूल्य विचलनों का मूल्यांकन और तत्काल सलाह प्रदान करता है।",
    footerDisclaimer: "एग्रीकनेक्ट राज्य सहकारी समितियों और FPO के साथ काम करने वाला एक पूरक डिजिटल सोर्सिंग चैनल है। फसलों के सौदे भौतिक निरीक्षण और आपसी प्रत्यक्ष अनुबंध समझौतों के अधीन हैं।",
    ctaSectionTitle: "अपने कृषि व्यापार को सुव्यवस्थित करने के लिए तैयार हैं?",
    ctaSectionDesc: "सत्यापित डायग्नोस्टिक्स और मूल्य सुरक्षा के साथ प्रतिदिन लेनदेन करने वाले सैकड़ों खरीदारों और स्थानीय FPO में शामिल हों।",
    ctaSectionBtn: "अभी शुरुआत करें"
  }
};

// Seeded static listings for Harvest Ledger ticker
const ledgerSeed = [
  { crop: "Tomatoes", region: "Nashik, MH", grade: "Grade A", price: "₹30.7/kg", qty: "500kg" },
  { crop: "Wheat", region: "Karnal, HR", grade: "Grade A", price: "₹23,500/ton", qty: "5 tons" },
  { crop: "Potatoes", region: "Shimla, HP", grade: "Grade B", price: "₹18.2/kg", qty: "1,200kg" },
  { crop: "Onions", region: "Nashik, MH", grade: "Grade C", price: "₹24.0/kg", qty: "800kg" },
  { crop: "Rice", region: "Karnal, HR", grade: "Grade A", price: "₹45.5/kg", qty: "2,000kg" },
];

export default function LandingPage() {
  const [lang, setLang] = useState<'en' | 'hi'>('en');
  const t = i18n[lang];

  return (
    <div className="min-h-screen bg-organic-canvas text-[#1C1A16] flex flex-col font-sans selection:bg-[#C9962C]/20 selection:text-[#C9962C] relative overflow-x-hidden">
      {/* Ambient Glow Orbs for visual depth */}
      <div className="fixed top-12 left-1/4 w-[550px] h-[550px] bg-[#C9962C]/10 rounded-full blur-[110px] pointer-events-none -z-10" />
      <div className="fixed bottom-20 right-1/4 w-[600px] h-[600px] bg-[#34432B]/8 rounded-full blur-[120px] pointer-events-none -z-10" />
      
      {/* Navigation Header */}
      <header className="px-6 py-4 border-b border-[#6B6459]/15 flex items-center justify-between sticky top-0 bg-white/60 backdrop-blur-md z-50">
        <span className="font-serif text-xl font-bold tracking-tight text-[#1C1A16] flex items-center gap-2">
          <span className="h-7 w-7 bg-[#34432B] text-white font-serif text-xs rounded-full flex items-center justify-center border border-[#C9962C]/30 shadow-sm">A</span>
          <span className="tracking-tight">AgriConnect</span>
        </span>
        
        <nav className="hidden md:flex items-center gap-10 text-xs font-mono uppercase tracking-widest text-[#6B6459]">
          <Link href="/about" className="hover:text-[#1C1A16] transition-colors relative group py-1">
            {t.navAbout}
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#C9962C] transition-all duration-300 group-hover:w-full"></span>
          </Link>
          <Link href="/buyer/browse" className="hover:text-[#1C1A16] transition-colors relative group py-1">
            {t.navBrowse}
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#C9962C] transition-all duration-300 group-hover:w-full"></span>
          </Link>
        </nav>

        <div className="flex items-center gap-4">
          {/* Language toggle button */}
          <button
            onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
            className="flex items-center gap-1.5 text-[10px] font-mono border border-[#6B6459]/30 hover:border-[#1C1A16] px-3 py-1.5 rounded transition-all text-[#6B6459] hover:text-[#1C1A16] cursor-pointer bg-white/40 shadow-xs"
          >
            <Globe2 className="w-3.5 h-3.5 text-[#C9962C]" />
            <span>{lang === 'en' ? 'हिन्दी (IN)' : 'English (US)'}</span>
          </button>
          
          <Link
            href="/login"
            className="bg-[#1C1A16] hover:bg-[#C9962C] hover:text-[#1C1A16] text-[#F6F1E7] px-5 py-2.5 rounded text-xs font-mono uppercase tracking-widest transition-all shadow-md hover:shadow-lg cursor-pointer"
          >
            {t.navEnter}
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="px-6 py-20 md:py-32 border-b border-[#6B6459]/15 relative overflow-hidden">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Hero Content Area */}
          <div className="lg:col-span-7 space-y-8 text-left z-10">
            <div className="inline-flex items-center gap-2 bg-[#34432B]/10 border border-[#34432B]/25 text-[#34432B] font-mono text-[10px] px-3 py-1 rounded-full uppercase tracking-wider font-semibold">
              <Sparkles className="w-3 h-3 text-[#C9962C]" />
              <span>{t.heroTag}</span>
            </div>
            <h1 className="font-serif text-5xl md:text-7xl font-bold tracking-tight leading-[1.05] text-[#1C1A16]">
              {t.heroTitle}
            </h1>
            <p className="text-base md:text-lg text-[#6B6459] max-w-2xl leading-relaxed">
              {t.heroSubtitle}
            </p>
            <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
              <Link
                href="/login"
                className="w-full sm:w-auto bg-[#34432B] hover:bg-[#C9962C] text-[#F6F1E7] hover:text-[#1C1A16] px-8 py-4 rounded text-xs font-mono uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5 cursor-pointer"
              >
                <span>{t.ctaFarmer}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/login"
                className="w-full sm:w-auto border border-[#6B6459]/50 hover:border-[#1C1A16] text-[#6B6459] hover:text-[#1C1A16] bg-white/20 hover:bg-white/60 px-8 py-4 rounded text-xs font-mono uppercase tracking-widest flex items-center justify-center transition-all hover:shadow-xs cursor-pointer"
              >
                <span>{t.ctaBuyer}</span>
              </Link>
            </div>
          </div>

          {/* Hero Image Container - Premium Asymmetry */}
          <div className="lg:col-span-5 relative z-10">
            <div className="relative hover-zoom-container rounded-2xl overflow-hidden shadow-2xl border border-[#6B6459]/20 aspect-4/3 lg:aspect-3/4">
              {/* Overlay shading gradient */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#1C1A16]/40 via-transparent to-transparent z-10 pointer-events-none" />
              {/* Premium Farm Image */}
              <img 
                src="/images/hero-field.jpg" 
                alt="Premium Sustainable Agriculture Field"
                className="w-full h-full object-cover hover-zoom-img"
              />
              <div className="absolute bottom-4 left-4 z-20 font-mono text-[9px] text-[#F6F1E7] uppercase tracking-widest bg-[#1C1A16]/75 px-3 py-1.5 rounded backdrop-blur-xs border border-white/10 flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#C9962C] animate-pulse"></span>
                <span>Verified Organic Partner Fields</span>
              </div>
            </div>
            
            {/* Soft decorative background glow */}
            <div className="absolute -top-12 -left-12 w-64 h-64 bg-[#C9962C]/10 rounded-full blur-3xl -z-10 pointer-events-none" />
            <div className="absolute -bottom-12 -right-12 w-64 h-64 bg-[#34432B]/10 rounded-full blur-3xl -z-10 pointer-events-none" />
          </div>

        </div>
      </section>

      {/* Harvest Ledger Marquee ticker */}
      <section className="bg-[#1C1A16] border-b border-[#6B6459]/20 py-6 overflow-hidden relative dot-grid-dark">
        <div className="max-w-7xl mx-auto px-6 mb-3 flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-widest text-[#6B6459] flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-red-500 animate-pulse"></span>
            <span>{t.ledgerTitle}</span>
          </span>
          <span className="hidden md:inline-block font-mono text-[9px] text-[#C9962C] uppercase tracking-widest">
            Updates real-time
          </span>
        </div>
        <div className="relative w-full flex items-center bg-[#1C1A16] py-2 border-y border-[#6B6459]/15">
          <div className="animate-marquee flex gap-16 text-[#F6F1E7]">
            {/* Render items twice to allow infinite loop visual */}
            {[...ledgerSeed, ...ledgerSeed, ...ledgerSeed].map((item, index) => (
              <div key={index} className="flex items-center gap-4 text-xs font-mono shrink-0 bg-[#F6F1E7]/5 px-4 py-2 rounded-lg border border-white/5 shadow-xs">
                <span className="h-2 w-2 rounded-full bg-[#C9962C]"></span>
                <span className="font-serif font-bold text-sm text-white">{item.crop}</span>
                <span className="text-[#6B6459]">{item.region}</span>
                <span className="h-5 px-1.5 bg-[#34432B] text-[#C9962C] text-[9px] rounded flex items-center justify-center font-bold border border-[#C9962C]/20">{item.grade.split(' ')[1]}</span>
                <span className="font-bold text-white">{item.price}</span>
                <span className="text-[#6B6459] font-semibold">({item.qty})</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Editorial Technology Features Grid */}
      <section className="py-24 md:py-36 px-6 bg-transparent">
        <div className="max-w-7xl mx-auto space-y-28 md:space-y-40">
          
          {/* Pillar 1: CropVision (Asymmetric Layout) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            
            {/* Left Content Column */}
            <div className="lg:col-span-6 space-y-6">
              <span className="font-mono text-xs text-[#C9962C] uppercase tracking-widest font-bold block">{t.pillarTag1}</span>
              <h2 className="font-serif text-4xl md:text-5xl font-bold tracking-tight text-[#1C1A16]">
                {t.pillarTitle1}
              </h2>
              <p className="text-sm md:text-base text-[#6B6459] leading-relaxed">
                {t.pillarDesc1}
              </p>
              <div className="pt-2">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#1C1A16] font-bold">
                  <Camera className="w-4 h-4 text-[#C9962C]" />
                  <span>CropVision Analysis Engine</span>
                </div>
              </div>
            </div>

            {/* Right Diagnostic Visual Column */}
            <div className="lg:col-span-6">
              <div className="relative hover-zoom-container rounded-2xl overflow-hidden border border-[#6B6459]/20 shadow-xl bg-[#1C1A16] p-4">
                
                {/* Image of Crop being scanned */}
                <div className="relative rounded-lg overflow-hidden aspect-video">
                  <img 
                    src="/images/diagnostics-tomatoes.jpg" 
                    alt="Visual Diagnosis Scanning Tomatoes"
                    className="w-full h-full object-cover hover-zoom-img"
                  />
                  {/* Artificial Scanner Laser overlay */}
                  <div className="absolute inset-x-0 top-1/3 h-1 bg-[#C9962C] opacity-80 shadow-[0_0_15px_#C9962C] animate-bounce z-20"></div>
                  <div className="absolute inset-0 bg-[#C9962C]/5 z-10"></div>
                </div>

                {/* Simulated Diagnostic Readout overlay card */}
                <div className="mt-4 pt-3 border-t border-[#6B6459]/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-[#F6F1E7]">
                  <div className="flex items-center gap-3">
                    <span className="h-10 w-10 bg-[#34432B] text-white font-mono text-lg font-bold rounded flex items-center justify-center border border-[#C9962C]/30 shadow-md">A</span>
                    <div>
                      <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider">Visual Index: Grade A</h4>
                      <p className="text-[10px] text-[#6B6459] font-mono">Confidence Level: 95.4%</p>
                    </div>
                  </div>
                  <div className="bg-[#34432B]/40 px-3 py-1.5 rounded border border-[#C9962C]/20 text-[10px] font-mono text-[#C9962C]">
                    Scan ID: #CV-TOM-827
                  </div>
                </div>

              </div>
            </div>
          </div>

          {/* Pillar 2: Voice-to-Market (Image-Left Content-Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            
            {/* Left Speech Parser UI Column */}
            <div className="lg:col-span-6 order-last lg:order-first">
              <div className="bg-[#1C1A16] text-[#F6F1E7] p-8 rounded-2xl border border-[#6B6459]/25 shadow-xl relative overflow-hidden dot-grid-dark">
                
                {/* Mic Pulsing Indicator */}
                <div className="flex items-center justify-between border-b border-[#6B6459]/20 pb-4 mb-6">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[#6B6459] block">Speech NLP Transcript Parser</span>
                  <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/25 px-2.5 py-1 rounded text-red-500 text-[9px] font-mono uppercase tracking-widest font-bold">
                    <span className="h-2 w-2 rounded-full bg-red-500 animate-ping"></span>
                    <span>Listening</span>
                  </div>
                </div>

                <div className="space-y-6">
                  {/* Speech transcript */}
                  <div className="p-4 bg-[#F6F1E7]/5 rounded-xl border border-[#6B6459]/25 font-mono text-xs text-[#C9962C] leading-relaxed italic relative">
                    &ldquo;I want to sell five hundred kgs of fresh organic tomatoes for 32 rupees per kg from Nashik cooperative&rdquo;
                    <Mic className="absolute right-3 top-3 w-4 h-4 text-[#C9962C]/30" />
                  </div>

                  {/* Extraction fields */}
                  <div className="space-y-3 font-mono text-xs">
                    <div className="flex justify-between items-center border-b border-[#6B6459]/15 pb-2">
                      <span className="text-[#6B6459]">Crop Extracted</span> 
                      <span className="text-white font-bold flex items-center gap-1.5">
                        <CheckCircle className="w-3.5 h-3.5 text-green-500" /> Tomatoes
                      </span>
                    </div>
                    <div className="flex justify-between items-center border-b border-[#6B6459]/15 pb-2">
                      <span className="text-[#6B6459]">Quantity / Volume</span> 
                      <span className="text-white font-bold">500 Kilograms (kg)</span>
                    </div>
                    <div className="flex justify-between items-center border-b border-[#6B6459]/15 pb-2">
                      <span className="text-[#6B6459]">Target Asking Price</span> 
                      <span className="text-[#C9962C] font-bold">₹32.00 / kg</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[#6B6459]">Region Sourced</span> 
                      <span className="text-white font-bold">Nashik, Maharashtra</span>
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* Right Content Column */}
            <div className="lg:col-span-6 space-y-6">
              <span className="font-mono text-xs text-[#C9962C] uppercase tracking-widest font-bold block">{t.pillarTag2}</span>
              <h2 className="font-serif text-4xl md:text-5xl font-bold tracking-tight text-[#1C1A16]">
                {t.pillarTitle2}
              </h2>
              <p className="text-sm md:text-base text-[#6B6459] leading-relaxed">
                {t.pillarDesc2}
              </p>
              <div className="pt-2">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#1C1A16] font-bold">
                  <Layers className="w-4 h-4 text-[#C9962C]" />
                  <span>Zero-learning digital onboarding</span>
                </div>
              </div>
            </div>

          </div>

          {/* Pillar 3: Fair-Price Predictor (Asymmetric Layout) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            
            {/* Left Content Column */}
            <div className="lg:col-span-6 space-y-6">
              <span className="font-mono text-xs text-[#C9962C] uppercase tracking-widest font-bold block">{t.pillarTag3}</span>
              <h2 className="font-serif text-4xl md:text-5xl font-bold tracking-tight text-[#1C1A16]">
                {t.pillarTitle3}
              </h2>
              <p className="text-sm md:text-base text-[#6B6459] leading-relaxed">
                {t.pillarDesc3}
              </p>
              <div className="pt-2">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#1C1A16] font-bold">
                  <TrendingUp className="w-4 h-4 text-[#C9962C]" />
                  <span>Fair-Value Market Indexing</span>
                </div>
              </div>
            </div>

            {/* Right Predictor Visual Column */}
            <div className="lg:col-span-6">
              <div className="bg-[#1C1A16] text-[#F6F1E7] p-8 rounded-2xl border border-[#6B6459]/25 shadow-xl space-y-6 dot-grid-dark">
                <div className="flex items-center justify-between border-b border-[#6B6459]/20 pb-4">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[#6B6459] block">Market Pricing Index Advisor</span>
                  <span className="h-2 w-2 rounded-full bg-green-500"></span>
                </div>
                
                {/* Advisor Stats */}
                <div className="space-y-4">
                  <div>
                    <span className="text-[10px] text-[#6B6459] font-mono block uppercase tracking-widest">Regional Benchmark (Nashik Tomatoes)</span>
                    <p className="font-mono text-2xl font-bold text-[#C9962C] mt-1">₹27.6 - ₹33.8 / kg</p>
                    <p className="text-[10px] text-[#6B6459] font-mono mt-0.5">Moving average (7-day): ₹30.70</p>
                  </div>
                  
                  {/* Clean Visual Progress Range Bar */}
                  <div className="relative pt-2">
                    <div className="h-1.5 w-full bg-[#6B6459]/30 rounded-full"></div>
                    {/* Fair range filled indicator */}
                    <div className="absolute top-2 left-1/4 right-1/4 h-1.5 bg-[#C9962C] rounded-full"></div>
                    {/* User listing dot indicator */}
                    <div className="absolute top-1 left-2/3 h-3.5 w-3.5 rounded-full bg-white border-2 border-[#C9962C] shadow-md"></div>
                  </div>
                  
                  <div className="p-3.5 bg-yellow-500/10 border border-yellow-500/25 rounded-lg text-[10px] font-mono text-[#C9962C] leading-relaxed">
                    <strong>Price Advisor:</strong> Asking ₹38.00/kg is higher than recent market averages. Lowering price toward ₹33.00/kg is expected to speed up buyer matching by 82%.
                  </div>
                </div>

              </div>
            </div>
          </div>

        </div>
      </section>

      {/* Grade Specification Matrix Section - Squarespace Grid */}
      <section className="bg-[#1C1A16] text-[#F6F1E7] px-6 py-28 border-t border-[#6B6459]/20 relative dot-grid-dark">
        <div className="max-w-6xl mx-auto space-y-16">
          <div className="text-center space-y-3">
            <span className="font-mono text-xs text-[#C9962C] uppercase tracking-widest font-bold block">{t.gradeSpec}</span>
            <h2 className="font-serif text-3xl md:text-5xl font-bold text-[#F6F1E7] tracking-tight">{t.gradeIndexTitle}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-8 border-t border-[#6B6459]/20">
            
            {/* Grade A Card */}
            <div className="bg-[#F6F1E7]/5 rounded-2xl border border-[#6B6459]/20 p-6 flex flex-col justify-between hover-zoom-container hover:border-[#C9962C]/40 transition-all duration-300">
              <div className="space-y-4">
                <div className="rounded-xl overflow-hidden aspect-video border border-[#6B6459]/20 shadow-inner">
                  <img 
                    src="/images/grade-a.jpg" 
                    alt="Grade A Crop"
                    className="w-full h-full object-cover hover-zoom-img"
                  />
                </div>
                <h3 className="font-serif font-bold text-lg text-white flex items-center gap-2">
                  <span className="h-6 w-6 bg-[#34432B] text-[#C9962C] text-xs font-mono font-bold rounded flex items-center justify-center border border-[#C9962C]/30 shadow-xs">A</span>
                  <span>{t.gradeA}</span>
                </h3>
                <p className="text-xs text-[#6B6459] leading-relaxed">{t.gradeADesc}</p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#6B6459]/10 flex items-center justify-between text-[9px] font-mono uppercase tracking-wider text-[#C9962C]">
                <span>Premium Quality Standard</span>
                <ShieldCheck className="w-4 h-4 text-green-500" />
              </div>
            </div>

            {/* Grade B Card */}
            <div className="bg-[#F6F1E7]/5 rounded-2xl border border-[#6B6459]/20 p-6 flex flex-col justify-between hover-zoom-container hover:border-[#C9962C]/40 transition-all duration-300">
              <div className="space-y-4">
                <div className="rounded-xl overflow-hidden aspect-video border border-[#6B6459]/20 shadow-inner">
                  <img 
                    src="/images/grade-b.jpg" 
                    alt="Grade B Crop"
                    className="w-full h-full object-cover hover-zoom-img"
                  />
                </div>
                <h3 className="font-serif font-bold text-lg text-white flex items-center gap-2">
                  <span className="h-6 w-6 bg-[#34432B] text-[#C9962C] text-xs font-mono font-bold rounded flex items-center justify-center border border-[#C9962C]/30 shadow-xs">B</span>
                  <span>{t.gradeB}</span>
                </h3>
                <p className="text-xs text-[#6B6459] leading-relaxed">{t.gradeBDesc}</p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#6B6459]/10 flex items-center justify-between text-[9px] font-mono uppercase tracking-wider text-[#6B6459]">
                <span>Commercial Standard</span>
                <span className="text-[#C9962C]">•</span>
              </div>
            </div>

            {/* Grade C Card */}
            <div className="bg-[#F6F1E7]/5 rounded-2xl border border-[#6B6459]/20 p-6 flex flex-col justify-between hover-zoom-container hover:border-[#C9962C]/40 transition-all duration-300">
              <div className="space-y-4">
                <div className="rounded-xl overflow-hidden aspect-video border border-[#6B6459]/20 shadow-inner">
                  <img 
                    src="/images/grade-c.jpg" 
                    alt="Grade C Crop"
                    className="w-full h-full object-cover hover-zoom-img"
                  />
                </div>
                <h3 className="font-serif font-bold text-lg text-white flex items-center gap-2">
                  <span className="h-6 w-6 bg-[#34432B] text-[#C9962C] text-xs font-mono font-bold rounded flex items-center justify-center border border-[#C9962C]/30 shadow-xs">C</span>
                  <span>{t.gradeC}</span>
                </h3>
                <p className="text-xs text-[#6B6459] leading-relaxed">{t.gradeCDesc}</p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#6B6459]/10 flex items-center justify-between text-[9px] font-mono uppercase tracking-wider text-yellow-600">
                <span>Processing Grade Only</span>
                <span>!</span>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Immersive CTA Banner Section */}
      <section className="relative py-28 md:py-36 px-6 bg-[#1C1A16] overflow-hidden text-center text-[#F6F1E7] border-t border-[#6B6459]/20">
        {/* Full screen background photo with dark mask overlay */}
        <div className="absolute inset-0 z-0 opacity-20 hover-zoom-container">
          <img 
            src="/images/banner-field.jpg" 
            alt="Farming field crop texture" 
            className="w-full h-full object-cover hover-zoom-img"
          />
        </div>
        <div className="absolute inset-0 bg-[#1C1A16]/90 z-10"></div>

        <div className="max-w-4xl mx-auto space-y-8 relative z-20">
          <span className="font-mono text-xs text-[#C9962C] uppercase tracking-[0.2em] font-bold block">SECURE DIGITAL SOURCING</span>
          <h2 className="font-serif text-4xl md:text-6xl font-bold tracking-tight text-[#F6F1E7] leading-tight">
            {t.ctaSectionTitle}
          </h2>
          <p className="text-sm md:text-base text-[#6B6459] max-w-2xl mx-auto leading-relaxed">
            {t.ctaSectionDesc}
          </p>
          <div className="pt-4">
            <Link 
              href="/login" 
              className="inline-flex items-center gap-3 bg-[#C9962C] hover:bg-[#C9962C]/90 text-[#1C1A16] font-mono uppercase tracking-widest text-xs font-bold px-8 py-4 rounded shadow-lg hover:shadow-xl transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              <span>{t.ctaSectionBtn}</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#1C1A16] text-[#6B6459] px-6 py-16 border-t border-[#6B6459]/10 relative z-10 dot-grid-dark">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start justify-between gap-12">
          <div className="max-w-md space-y-4">
            <span className="font-serif text-2xl font-bold text-[#F6F1E7] block tracking-tight">AgriConnect</span>
            <p className="text-xs leading-relaxed text-[#6B6459]">
              {t.footerDisclaimer}
            </p>
          </div>
          <div className="flex flex-col gap-3 font-mono text-[11px] uppercase tracking-widest">
            <Link href="/about" className="hover:text-[#F6F1E7] transition-colors">{t.navAbout}</Link>
            <Link href="/buyer/browse" className="hover:text-[#F6F1E7] transition-colors">{t.navBrowse}</Link>
            <Link href="/login" className="hover:text-[#F6F1E7] transition-colors">{t.navEnter}</Link>
          </div>
        </div>
        <div className="max-w-6xl mx-auto pt-8 mt-12 border-t border-[#6B6459]/10 flex flex-col sm:flex-row items-center justify-between text-[10px] gap-4 text-[#6B6459]">
          <span>© 2026 AgriConnect. Sourced directly from regional farmers. All rights reserved.</span>
          <span className="font-mono text-[9px] uppercase tracking-widest text-[#C9962C]">LEGALLY COMPLIANT DIGITAL SOURCING CHANNEL</span>
        </div>
      </footer>
    </div>
  );
}

