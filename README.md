This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## AI/ML Evaluation & Limitations

- **AI-Written Messy Test Set:** `ai-service/data/nlp/test_real_ai_written.jsonl` is **AI-written, messy Hinglish/ASR-style; NOT human-collected; likely optimistic**.
- **Human-Written Test Set (`ai-service/data/nlp/test_real_human.jsonl`):** Empty placeholder for 20–30 human-collected sentences. Format (one JSON object per line, BIO tags `B-CROP`/`I-CROP`/`B-QUANTITY`/`I-QUANTITY`/`B-UNIT`/`B-PRICE`/`I-PRICE`/`O`):
  ```json
  {"text": "500 kg tamatar 30 rs", "tokens": ["500", "kg", "tamatar", "30", "rs"], "labels": ["B-QUANTITY", "B-UNIT", "B-CROP", "B-PRICE", "O"]}
  ```
- **Limitations:**
  1. **Templated NLP Data Origin:** AgriNLP training sentences originate from synthetic templates; held-out evaluation uses template-disjoint splits plus `test_hard.jsonl` and `test_real_ai_written.jsonl`.
  2. **Interval Under-Coverage Under Inflation Shift:** Fair-Price Conformalized Quantile Regression (CQR) assumes exchangeability, which breaks under the 2025–26 price level shift (causing under-coverage below nominal 80%, especially for Onions and Rice).
  3. **CropVision Trained on Augmented Synthetic Images:** CropVision is trained on augmented synthetic-realistic 224×224 produce images (`real-image validation pending` until real photos are placed in `ai-service/data/vision/real/`).
