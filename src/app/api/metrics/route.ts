import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET() {
  try {
    const reportPath = path.join(process.cwd(), 'ai-service', 'evaluation_report.json');
    if (!fs.existsSync(reportPath)) {
      return NextResponse.json({ error: 'Evaluation report not found' }, { status: 404 });
    }
    const raw = fs.readFileSync(reportPath, 'utf8');
    return NextResponse.json(JSON.parse(raw));
  } catch (err) {
    console.error('Metrics API error:', err);
    return NextResponse.json({ error: 'Failed to load evaluation metrics' }, { status: 500 });
  }
}
