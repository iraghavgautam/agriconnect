import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { getSession } from '@/lib/auth';

const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const contentType = request.headers.get('content-type') || '';
    let buffer: Buffer | null = null;
    let ext = 'jpg';

    if (contentType.includes('application/json')) {
      const body = await request.json().catch(() => null);
      const b64 = body?.imageBase64 || '';
      if (!b64 || typeof b64 !== 'string') {
        return NextResponse.json({ error: 'No image provided' }, { status: 400 });
      }

      const match = b64.match(/^data:image\/([a-zA-Z0-9]+);base64,/);
      if (!match) {
        return NextResponse.json({ error: 'Invalid base64 image header. Allowed: jpeg, png, webp.' }, { status: 400 });
      }
      const rawExt = match[1].toLowerCase();
      ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
      if (!ALLOWED_EXTENSIONS.has(ext)) {
        return NextResponse.json({ error: 'Unsupported image format. Allowed: jpg, png, webp.' }, { status: 400 });
      }

      const data = b64.replace(/^data:image\/[a-zA-Z0-9]+;base64,/, '');
      buffer = Buffer.from(data, 'base64');
    } else if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;
      if (!file) {
        return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
      }
      const safeName = path.basename(file.name || 'upload.jpg');
      const rawExt = safeName.split('.').pop()?.toLowerCase() || '';
      ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
      if (!ALLOWED_EXTENSIONS.has(ext) || (file.type && !file.type.startsWith('image/'))) {
        return NextResponse.json({ error: 'Unsupported file type. Allowed: jpg, png, webp.' }, { status: 400 });
      }
      const bytes = await file.arrayBuffer();
      buffer = Buffer.from(bytes);
    }

    if (!buffer || buffer.length === 0) {
      return NextResponse.json({ error: 'Invalid upload payload' }, { status: 400 });
    }

    if (buffer.length > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: 'Image exceeds 5MB maximum upload size.' }, { status: 413 });
    }

    const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const filename = `crop-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
    const filePath = path.resolve(uploadsDir, filename);

    // Path traversal guard
    if (!filePath.startsWith(uploadsDir + path.sep)) {
      return NextResponse.json({ error: 'Invalid file path' }, { status: 400 });
    }

    fs.writeFileSync(filePath, buffer);

    return NextResponse.json({ url: `/uploads/${filename}`, success: true });
  } catch (err) {
    console.error('Image upload error:', err);
    return NextResponse.json({ error: 'Failed to process image upload' }, { status: 500 });
  }
}
