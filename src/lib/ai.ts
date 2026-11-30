import { prisma } from './db';

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000';

// 1. CropVision Quality Score Interface
export interface CropVisionMetrics {
  totalBlemishPercentage?: number;
  necroticPercentage?: number;
  bruisePercentage?: number;
  textureLaplacianVar?: number;
  gridUniformityVar?: number;
  colorStd?: number;
  modelArchitecture?: string;
  visionEngine?: string;
}

export interface CropVisionResult {
  grade: 'A' | 'B' | 'C';
  fullGradeName?: string;
  confidencePercent: number;
  isValidCrop?: boolean;
  needsManualInspection?: boolean;
  status?: string;
  defectsDetected: string[];
  modelSource?: 'ml_cv_service' | 'heuristic_fallback';
  metrics?: CropVisionMetrics;
}

export async function analyzeCropImage(
  imageInput: string | { fileName?: string; imageBase64?: string }
): Promise<CropVisionResult> {
  const fileName = typeof imageInput === 'string' ? imageInput : imageInput.fileName || '';
  const imageBase64 = typeof imageInput === 'object' ? imageInput.imageBase64 : undefined;

  // Attempt real Computer Vision via FastAPI ML Service (POST /api/vision/predict)
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const res = await fetch(`${ML_SERVICE_URL}/api/vision/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileName, imageBase64 }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      return {
        grade: data.grade,
        fullGradeName: data.fullGradeName || `Grade ${data.grade}`,
        confidencePercent: data.confidencePercent,
        isValidCrop: data.isValidCrop ?? true,
        needsManualInspection: data.needsManualInspection ?? false,
        status: data.status ?? 'graded',
        defectsDetected: data.defectsDetected || [],
        modelSource: 'ml_cv_service',
        metrics: {
          ...data.metrics,
          visionEngine: data.metrics?.modelArchitecture || 'CropVision Neural Ensemble',
        },
      };
    }
  } catch {
    // If ML service is offline, seamlessly fall back to local heuristic simulation
  }

  // If ML service is offline or unreachable
  return {
    grade: 'B',
    fullGradeName: 'Grade B (Advisory)',
    confidencePercent: 50.0,
    defectsDetected: ['AI Service offline - advisory manual inspection recommended'],
    modelSource: 'heuristic_fallback',
    metrics: { totalBlemishPercentage: 0, visionEngine: 'CropVision Offline Fallback' },
  };
}

// 2. Voice-to-Market Parser Interface
export interface ParsedVoiceListing {
  cropName: string;
  quantity: string;
  unit: string;
  askingPrice: string;
  confidence?: number;
  engine?: string;
}

export async function parseVoiceListingAsync(text: string): Promise<ParsedVoiceListing> {
  // Try AI service AgriNLP Token Classifier (POST /api/nlp/analyze)
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);

    const res = await fetch(`${ML_SERVICE_URL}/api/nlp/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      return {
        cropName: data.cropName,
        quantity: data.quantity,
        unit: data.unit,
        askingPrice: data.askingPrice,
        confidence: data.confidence,
        engine: data.modelArchitecture || 'AgriNLP Sequence Token Classifier (BIO NER)',
      };
    }
  } catch {
    // Fallback to local regex parser
  }

  return parseVoiceListing(text);
}

export function parseVoiceListing(text: string): ParsedVoiceListing {
  const cleanText = text.toLowerCase();

  // Extract Crop Name
  let cropName = '';
  const crops = ['tomatoes', 'tomato', 'wheat', 'rice', 'potatoes', 'potato', 'onions', 'onion'];
  for (const crop of crops) {
    if (cleanText.includes(crop)) {
      if (crop.startsWith('tomato')) cropName = 'Tomatoes';
      else if (crop.startsWith('potato')) cropName = 'Potatoes';
      else if (crop.startsWith('onion')) cropName = 'Onions';
      else cropName = crop.charAt(0).toUpperCase() + crop.slice(1);
      break;
    }
  }

  // Extract Quantity & Unit
  let quantity = '';
  let unit = 'kg';

  const qtyUnitRegex = /(\d+)\s*(kg|kgs|kilogram|kilograms|ton|tons|tonne|tonnes|quintal|quintals|bag|bags|q)\b/;
  const qtyUnitMatch = cleanText.match(qtyUnitRegex);

  if (qtyUnitMatch) {
    quantity = qtyUnitMatch[1];
    const matchedUnit = qtyUnitMatch[2];
    if (matchedUnit.startsWith('ton')) unit = 'tons';
    else if (matchedUnit.startsWith('quint')) unit = 'quintals';
    else if (matchedUnit.startsWith('bag')) unit = 'bags';
    else unit = 'kg';
  } else {
    const standaloneNumMatch = cleanText.match(/\b\d+\b/);
    if (standaloneNumMatch) {
      quantity = standaloneNumMatch[0];
    }
  }

  // Extract Price
  let askingPrice = '';
  const pricePatterns = [
    /(?:rs\.?|rupees?|price|rate)\s*(?:is|of|at)?\s*(\d+)/,
    /(\d+)\s*(?:rs\.?|rupees?)/,
    /(?:for|at)\s*(\d+)\s*(?:rupees?|rs)/,
    /(?:for|at)\s*(\d+)\b(?!.*\b(?:kg|kgs|kilograms|tons|quintals)\b)/,
  ];

  for (const pattern of pricePatterns) {
    const match = cleanText.match(pattern);
    if (match && match[1] !== quantity) {
      askingPrice = match[1];
      break;
    }
  }

  if (!askingPrice) {
    const allNumbers = cleanText.match(/\b\d+\b/g);
    if (allNumbers && allNumbers.length >= 2) {
      const secondNum = allNumbers.find((num) => num !== quantity);
      if (secondNum) {
        askingPrice = secondNum;
      }
    }
  }

  const recognizedCount = [cropName, quantity, askingPrice].filter(Boolean).length;
  const conf = recognizedCount === 3 ? 95.0 : recognizedCount === 2 ? 75.0 : recognizedCount === 1 ? 50.0 : 0.0;

  return {
    cropName,
    quantity,
    unit,
    askingPrice,
    confidence: conf,
    engine: 'Rule-Based Speech NLP Extractor (Fallback)',
  };
}

// 3. Fair-Price Predictor Interface
export interface FairPriceRange {
  low: number;
  high: number;
  avg: number;
  currency: string;
  modelSource?: 'ml_service' | 'db_fallback';
  modelName?: string;
  r2Score?: number;
  mae?: number;
  inferenceTimeMs?: number;
}

export async function predictFairPrice(
  crop: string,
  district: string,
  dateStr?: string
): Promise<FairPriceRange> {
  const defaultCurrency = 'INR';

  // 1. Try real Scikit-Learn RandomForestRegressor via Python FastAPI microservice (POST /api/price/predict)
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);

    const res = await fetch(`${ML_SERVICE_URL}/api/price/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ crop, district }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const mlData = await res.json();
      const avg = mlData.predictedPrice ?? mlData.avg;
      return {
        low: mlData.low ?? Math.round(avg * 0.92 * 10) / 10,
        high: mlData.high ?? Math.round(avg * 1.08 * 10) / 10,
        avg: avg,
        currency: mlData.currency || defaultCurrency,
        modelSource: 'ml_service',
        modelName: mlData.modelName || 'APMC Fair-Price Regressor',
        r2Score: mlData.metrics?.r2_score,
        mae: mlData.metrics?.mae,
      };
    }
  } catch {
    // Fallback smoothly to database average if offline
  }

  // 2. Database Fallback (7-Day Moving Average over Prisma SQLite records)
  const fallbackPrices: Record<string, number> = {
    Tomatoes: 30,
    Wheat: 22,
    Rice: 45,
    Potatoes: 18,
    Onions: 25,
  };

  try {
    const records = await prisma.priceHistory.findMany({
      where: {
        cropName: { contains: crop },
        district: { equals: district },
        ...(dateStr ? { date: { lte: dateStr } } : {}),
      },
      orderBy: { date: 'desc' },
      take: 7,
    });

    if (records && records.length > 0) {
      const sum = records.reduce((acc, curr) => acc + curr.avgPricePerUnit, 0);
      const avg = Math.round((sum / records.length) * 10) / 10;
      return {
        low: Math.round(avg * 0.92 * 10) / 10,
        high: Math.round(avg * 1.08 * 10) / 10,
        avg,
        currency: defaultCurrency,
        modelSource: 'db_fallback',
        modelName: '7-Day APMC Moving Average (SQLite DB Fallback)',
      };
    }
  } catch (err) {
    console.error('Error fetching price history from DB fallback:', err);
  }

  // 3. Static fallback
  const normCrop = crop.charAt(0).toUpperCase() + crop.slice(1).toLowerCase();
  const base = fallbackPrices[normCrop] || 25;
  return {
    low: Math.round(base * 0.92 * 10) / 10,
    high: Math.round(base * 1.08 * 10) / 10,
    avg: base,
    currency: defaultCurrency,
    modelSource: 'db_fallback',
    modelName: 'Baseline Heuristic Matrix',
  };
}
