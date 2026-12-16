import { describe, expect, it } from 'vitest';
import { OG_CACHE_CONTROL } from '@/lib/og';
import { GET } from './route';

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

describe('GET /api/og', () => {
  it('returns a cacheable PNG for supplied title and subtitle', async () => {
    const response = await GET(
      new Request(
        'https://cscosmos.vercel.app/api/og?title=Heap%20Anatomy&subtitle=Allocators%20%26%20arenas&kind=lesson',
      ),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/png');
    expect(response.headers.get('cache-control')).toBe(OG_CACHE_CONTROL);

    const bytes = new Uint8Array(await response.arrayBuffer());
    expect(bytes.length).toBeGreaterThan(1_000);
    expect(Array.from(bytes.slice(0, 8))).toEqual(PNG_MAGIC);
  });

  it('clamps oversized and control-character input to a valid image', async () => {
    const title = encodeURIComponent(`Bad\u0000title ${'x'.repeat(500)}`);
    const subtitle = encodeURIComponent(`Line1\nLine2 ${'y'.repeat(700)}`);
    const response = await GET(
      new Request(
        `https://cscosmos.vercel.app/api/og?title=${title}&subtitle=${subtitle}&kind=${encodeURIComponent(
          'Interview Question!',
        )}`,
      ),
    );

    expect(response.status).toBe(200);
    const bytes = new Uint8Array(await response.arrayBuffer());
    expect(Array.from(bytes.slice(0, 8))).toEqual(PNG_MAGIC);
  });
});
