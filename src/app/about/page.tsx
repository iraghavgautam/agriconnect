'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Sparkles, Mic, TrendingUp, ShieldAlert, Award, Database, Cpu, Users } from 'lucide-react';

interface EvalMetrics {
  models?: {
    computerVision?: {
      name: string;
      dataSource?: string;
      realImageAccuracy?: string | number;
      weights?: number[];
      testAccuracy: number;
      weightedF1: number;
      avgConfidence: number;
    };
    nlp?: {
      name: string;
      tokenF1: number;
      entityExactMatchF1: number;
      realAiWrittenTestSet?: {
        sentences: number;
        tokenWeightedF1: number;
        entityExactMatchF1: number;
      };
      realHumanTestSet?: {
        status?: string;
        sentences: number;
        tokenWeightedF1?: number;
        entityExactMatchF1?: number;
      };
    };
    pricePrediction?: {
      name: string;
      r2Score: number;
      mae: number;
      rmse: number;
      intervalCoverage?: number;
      cqrSelectedVariant?: string;
      cqrCoverageLabel?: string;
      cqrVariants?: {
        full_2024?: { empiricalCoveragePct: number };
        recent_6m_2024?: { empiricalCoveragePct: number };
      };
      comparisonNote?: string;
    };
  };
}

export default function AboutPage() {
  const [metrics, setMetrics] = useState<EvalMetrics | null>(null);

  useEffect(() => {
    fetch('/api/metrics')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d) setMetrics(d); })
      .catch(() => {});
  }, []);

  const cv = metrics?.models?.computerVision;
  const nlp = metrics?.models?.nlp;
  const price = metrics?.models?.pricePrediction;
  return (
    <div className="min-h-screen bg-organic-canvas text-[#1C1A16] flex flex-col justify-between selection:bg-[#C9962C]/20 selection:text-[#C9962C] font-sans relative overflow-x-hidden">
      {/* Ambient Glow Orbs for visual depth */}
      <div className="fixed top-12 left-1/4 w-[500px] h-[500px] bg-[#C9962C]/10 rounded-full blur-[100px] pointer-events-none -z-10" />
      <div className="fixed bottom-20 right-1/4 w-[550px] h-[550px] bg-[#34432B]/8 rounded-full blur-[110px] pointer-events-none -z-10" />

      {/* Header */}
      <header className="px-6 py-4 border-b border-[#6B6459]/15 bg-white/60 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-sm text-[#6B6459] hover:text-[#1C1A16] transition-colors font-medium">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Landing</span>
          </Link>
          <span className="font-mono text-xs uppercase tracking-widest text-[#6B6459] bg-white/70 px-3 py-1 rounded-full border border-[#6B6459]/15">About the Technology</span>
        </div>
      </header>

      {/* Main explanation content */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-6 md:p-12 space-y-12 my-4">
        {/* Intro */}
        <div className="space-y-4">
          <span className="font-mono text-xs text-[#C9962C] uppercase tracking-wider font-bold">INTEGRATED TECHNOLOGY STATEMENT</span>
          <h1 className="font-serif text-4xl md:text-5xl font-bold tracking-tight text-[#1C1A16] leading-tight">
            How AgriConnect&apos;s AI Pillars Work.
          </h1>
          <p className="text-sm md:text-base text-[#6B6459] max-w-3xl leading-relaxed">
            AgriConnect is designed around three distinct technology pillars that address trust, accessibility, and price discovery in localized bulk sourcing. The platform functions as a <strong>complementary B2B channel</strong> alongside established FPOs and mandi cooperatives, contributing additional price transparency and buyer access.
          </p>
        </div>

        {/* College Engineering Architecture Flow */}
        <div className="glass-card-dark p-6 rounded-2xl shadow-xl space-y-4">
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#C9962C] font-semibold block">SYSTEM ARCHITECTURE &amp; DATA PIPELINE</span>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2 text-center">
            <div className="bg-[#F6F1E7]/5 p-4 rounded-lg border border-white/5 space-y-2">
              <Users className="w-6 h-6 text-[#C9962C] mx-auto" />
              <h4 className="font-mono text-xs font-bold text-white uppercase">1. Farmer Input</h4>
              <p className="text-[11px] text-[#6B6459]">Voice capture in Hindi/English + photo upload</p>
            </div>
            <div className="bg-[#F6F1E7]/5 p-4 rounded-lg border border-white/5 space-y-2">
              <Cpu className="w-6 h-6 text-[#C9962C] mx-auto" />
              <h4 className="font-mono text-xs font-bold text-white uppercase">2. AI Inference</h4>
              <p className="text-[11px] text-[#6B6459]">CropVision grading &amp; Fair-Price range estimation</p>
            </div>
            <div className="bg-[#F6F1E7]/5 p-4 rounded-lg border border-white/5 space-y-2">
              <Database className="w-6 h-6 text-[#C9962C] mx-auto" />
              <h4 className="font-mono text-xs font-bold text-white uppercase">3. Live Ledger</h4>
              <p className="text-[11px] text-[#6B6459]">Relational persistence with SQLite &amp; Prisma</p>
            </div>
            <div className="bg-[#F6F1E7]/5 p-4 rounded-lg border border-white/5 space-y-2">
              <Award className="w-6 h-6 text-[#C9962C] mx-auto" />
              <h4 className="font-mono text-xs font-bold text-white uppercase">4. Buyer Match</h4>
              <p className="text-[11px] text-[#6B6459]">Filtered browse &amp; direct phone trade inquiry</p>
            </div>
          </div>
        </div>

        {/* Dynamic visual separator */}
        <div className="h-[1px] w-full bg-[#6B6459]/15" />

        {/* Detailed tech explanations */}
        <div className="space-y-10">
          
          {/* Pillar 1 Detail */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-4 flex items-center gap-2 font-serif text-lg font-bold text-[#1C1A16]">
              <Sparkles className="w-5 h-5 text-[#C9962C] shrink-0" />
              <span>CropVision Computer Vision</span>
            </div>
            <div className="md:col-span-8 space-y-3">
              <p className="text-xs md:text-sm text-[#6B6459] leading-relaxed">
                CropVision performs multi-channel computer vision diagnostics on produce photographs. Powered by a Python FastAPI microservice, it extracts 36 color, texture, and blemish features and grades produce (A, B, C) using an ensemble ({cv?.weights ? `${cv.weights[0]}*MLP + ${cv.weights[1]}*RF` : 'MLP + Random Forest'}).
                {cv ? ` Held-out test accuracy: ${(cv.testAccuracy * 100).toFixed(1)}% (${cv.dataSource || 'augmented/synthetic-realistic, real-image validation pending'}; real-image accuracy: ${typeof cv.realImageAccuracy === 'number' ? `${(cv.realImageAccuracy * 100).toFixed(1)}%` : (cv.realImageAccuracy || 'not evaluated')}).` : ''}
              </p>
              <div className="p-3.5 bg-[#1C1A16] text-[#F6F1E7] border border-[#6B6459]/20 rounded text-xs flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-[#C9962C] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white font-mono text-[10px] uppercase block mb-1">Visual Advisory Note:</strong>
                  All CropVision outputs are preliminary automated estimations designed to assist initial matching. They do not replace certified physical testing or official government grading standards.
                </div>
              </div>
            </div>
          </div>

          {/* Pillar 2 Detail */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-4 flex items-center gap-2 font-serif text-lg font-bold text-[#1C1A16]">
              <Mic className="w-5 h-5 text-[#C9962C] shrink-0" />
              <span>Voice-to-Market Sourcing Listing</span>
            </div>
            <div className="md:col-span-8 space-y-3">
              <p className="text-xs md:text-sm text-[#6B6459] leading-relaxed">
                To simplify digital listing, Voice-to-Market captures spoken sentences in English, Hindi, or Hinglish using browser Speech-to-Text and processes them with our <strong>AgriNLP BIO Sequence Token Classifier</strong> (with logged regex fallbacks).
                {nlp ? ` Template-disjoint held-out Entity F1: ${nlp.entityExactMatchF1.toFixed(4)}${nlp.realAiWrittenTestSet ? `; AI-written messy Hinglish (NOT human-collected; likely optimistic, ${nlp.realAiWrittenTestSet.sentences} sents) Entity F1: ${nlp.realAiWrittenTestSet.entityExactMatchF1.toFixed(4)}` : ''}; human-written eval: ${nlp.realHumanTestSet?.status === 'not evaluated' ? 'not evaluated' : (nlp.realHumanTestSet?.entityExactMatchF1?.toFixed(4) ?? 'not evaluated')}.` : ''}
              </p>
              <p className="text-xs md:text-sm text-[#6B6459] leading-relaxed">
                Farmers review these extracted parameters on an <strong>editable confirmation screen</strong> prior to publication. This ensures that any speech recognition variance can be manually verified and adjusted, maintaining full data control.
              </p>
            </div>
          </div>

          {/* Pillar 3 Detail */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-4 flex items-center gap-2 font-serif text-lg font-bold text-[#1C1A16]">
              <TrendingUp className="w-5 h-5 text-[#C9962C] shrink-0" />
              <span>LGBM &amp; CQR Fair-Price Predictor</span>
            </div>
            <div className="md:col-span-8 space-y-3">
              <p className="text-xs md:text-sm text-[#6B6459] leading-relaxed">
                The Fair-Price Predictor is powered by <strong>{price?.name || 'LGBMRegressor'}</strong>
                {price ? ` (Temporal-split headline: R² = ${price.r2Score.toFixed(4)}, MAE = ₹${price.mae.toFixed(2)}/kg, RMSE = ₹${price.rmse.toFixed(2)}/kg)` : ''}.
                It evaluates seasonal cyclical features, district coefficients, and weather signals alongside Conformalized Quantile Regression (CQR) intervals ({price?.cqrCoverageLabel || 'nominal 80%'}; full-2024: {price?.cqrVariants?.full_2024?.empiricalCoveragePct ?? 'N/A'}%, recent-6m selected on pre-2025 validation data, not test: {price?.cqrVariants?.recent_6m_2024?.empiricalCoveragePct ?? 'N/A'}%). {price?.comparisonNote || ''}
              </p>
              <p className="text-xs md:text-sm text-[#6B6459] leading-relaxed">
                The Next.js backend connects directly to this Python ML microservice via high-speed REST endpoints, with an automated fallback to local SQLite database averages if the microservice is offline, guaranteeing high availability.
              </p>
            </div>
          </div>

          {/* Verification Badge Detail */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-4 flex items-center gap-2 font-serif text-lg font-bold text-[#1C1A16]">
              <Award className="w-5 h-5 text-[#C9962C] shrink-0" />
              <span>Verification &amp; Mandi Alignment</span>
            </div>
            <div className="md:col-span-8 space-y-3">
              <p className="text-xs md:text-sm text-[#6B6459] leading-relaxed">
                Trust is established using telephone verification badges. AgriConnect has <strong>no payment integration or escrow accounts</strong>. Instead, the platform enables direct buyer-farmer contract negotiations, operating alongside traditional mandi cooperatives and FPOs as a complementary legally-compliant sourcing option.
              </p>
            </div>
          </div>

          {/* Limitations Section */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start pt-4 border-t border-[#6B6459]/15">
            <div className="md:col-span-4 flex items-center gap-2 font-serif text-lg font-bold text-[#1C1A16]">
              <ShieldAlert className="w-5 h-5 text-[#8B5E3C] shrink-0" />
              <span>Known Limitations</span>
            </div>
            <div className="md:col-span-8 space-y-2 text-xs md:text-sm text-[#6B6459] leading-relaxed">
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong>Templated &amp; AI-Written NLP Data:</strong> AgriNLP training data is generated from structured English/Hinglish templates; <code>test_real_ai_written.jsonl</code> is AI-written, messy Hinglish/ASR-style (NOT human-collected; likely optimistic), while <code>test_real_human.jsonl</code> awaits human sentences.</li>
                <li><strong>Interval Under-Coverage Under Inflation Shift:</strong> Fair-Price CQR assumes exchangeability, which breaks under the 2025–26 price level shift—empirical coverage falls below nominal 80% (especially for Onions and Rice &lt; 70%).</li>
                <li><strong>CropVision Augmented Synthetic Images:</strong> CropVision is currently trained on augmented/synthetic-realistic 224×224 produce images; real-image validation on field photos (`data/vision/real/`) is pending.</li>
              </ul>
            </div>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="bg-[#1C1A16] text-[#6B6459] px-6 py-8 border-t border-[#6B6459]/10">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between text-[10px] gap-4">
          <span>© 2026 AgriConnect. Sourced directly from regional producers. All rights reserved.</span>
          <span className="font-mono text-[9px] uppercase tracking-widest text-[#C9962C]">LEGALLY COMPLIANT B2B DIGITAL CHANNEL</span>
        </div>
      </footer>
    </div>
  );
}
