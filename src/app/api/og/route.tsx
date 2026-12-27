import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ReactElement } from 'react';
import { ImageResponse } from 'next/og';
import {
  OG_CACHE_CONTROL,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  normalizeOgParams,
  type NormalizedOgParams,
} from '@/lib/og';

export const runtime = 'nodejs';

interface LocalFont {
  name: string;
  data: Buffer;
  weight: 400 | 700;
  style: 'normal';
}

const LOCAL_FONTS = [
  {
    file: 'space-grotesk-latin-wght-normal.woff2',
    name: 'Space Grotesk',
    weight: 700 as const,
  },
  {
    file: 'inter-latin-wght-normal.woff2',
    name: 'Inter',
    weight: 400 as const,
  },
];

let localFontsPromise: Promise<LocalFont[]> | null = null;
let useLocalFonts = true;

async function loadLocalFonts(): Promise<LocalFont[]> {
  if (!localFontsPromise) {
    localFontsPromise = Promise.all(
      LOCAL_FONTS.map(async (font): Promise<LocalFont | null> => {
        try {
          const data = await readFile(
            join(process.cwd(), 'public', 'fonts', font.file),
          );
          return {
            name: font.name,
            data: Buffer.from(data),
            weight: font.weight,
            style: 'normal',
          };
        } catch {
          return null;
        }
      }),
    ).then((fonts) => fonts.filter((font): font is LocalFont => font !== null));
  }
  return localFontsPromise;
}

async function encodeImage(
  element: ReactElement,
  fonts?: LocalFont[],
): Promise<ArrayBuffer> {
  const image = new ImageResponse(element, {
    width: OG_IMAGE_WIDTH,
    height: OG_IMAGE_HEIGHT,
    ...(fonts && fonts.length > 0 ? { fonts } : {}),
  });
  return image.arrayBuffer();
}

async function renderOgPng(params: NormalizedOgParams): Promise<ArrayBuffer> {
  const element = renderOgCard(params);

  if (useLocalFonts) {
    const fonts = await loadLocalFonts();
    if (fonts.length > 0) {
      try {
        return await encodeImage(element, fonts);
      } catch {
        // @vercel/og/Satori does not parse WOFF2 in every runtime. Degrade to
        // the built-in font rather than failing the request.
        useLocalFonts = false;
      }
    }
  }

  return encodeImage(element);
}

function renderOgCard({ title, subtitle, kind }: NormalizedOgParams): ReactElement {
  const titleLength = Array.from(title).length;
  const titleSize = titleLength > 68 ? 50 : titleLength > 42 ? 60 : 74;
  const subtitleSize = Array.from(subtitle).length > 120 ? 26 : 30;
  const kindLabel = kind ? kind.replace(/-/g, ' ').toUpperCase() : '';

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '64px 72px',
        position: 'relative',
        overflow: 'hidden',
        color: '#f8fafc',
        background:
          'linear-gradient(135deg, #09090b 0%, #0b1120 55%, #172554 100%)',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: -200,
          right: -140,
          width: 560,
          height: 560,
          borderRadius: 280,
          background:
            'radial-gradient(circle, rgba(37, 99, 235, 0.4) 0%, rgba(37, 99, 235, 0) 70%)',
          display: 'flex',
        }}
      />

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              background: '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: '-0.04em',
              fontFamily: 'Space Grotesk',
            }}
          >
            CS
          </div>
          <div
            style={{
              fontSize: 34,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              color: '#f8fafc',
              fontFamily: 'Space Grotesk',
            }}
          >
            CSCosmos
          </div>
        </div>

        {kindLabel ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '10px 18px',
              borderRadius: 999,
              border: '1px solid rgba(148, 163, 184, 0.35)',
              background: 'rgba(15, 23, 42, 0.65)',
              color: '#93c5fd',
              fontSize: 20,
              fontWeight: 600,
              letterSpacing: '0.12em',
            }}
          >
            {kindLabel}
          </div>
        ) : null}
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
          maxWidth: 1010,
        }}
      >
        <div
          style={{
            fontSize: titleSize,
            fontWeight: 700,
            lineHeight: 1.08,
            letterSpacing: '-0.03em',
            color: '#f8fafc',
            fontFamily: 'Space Grotesk',
          }}
        >
          {title}
        </div>
        {subtitle ? (
          <div
            style={{
              fontSize: subtitleSize,
              lineHeight: 1.4,
              color: '#a1a1aa',
              maxWidth: 940,
              fontFamily: 'Inter',
            }}
          >
            {subtitle}
          </div>
        ) : null}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: '1px solid rgba(148, 163, 184, 0.25)',
          paddingTop: 24,
        }}
      >
        <div style={{ fontSize: 22, color: '#94a3b8', letterSpacing: '0.01em' }}>
          Interactive CS visualizers · deep dives · interview prep
        </div>
        <div style={{ fontSize: 22, color: '#60a5fa', fontWeight: 600 }}>
          cscosmos.vercel.app
        </div>
      </div>
    </div>
  );
}

function readOgParams(searchParams: URLSearchParams): NormalizedOgParams {
  return normalizeOgParams({
    title: searchParams.get('title'),
    subtitle: searchParams.get('subtitle'),
    domain: searchParams.get('domain'),
    kind: searchParams.get('kind'),
  });
}

// Cards depend only on normalized public metadata. Share simultaneous renders
// across requests on the same warm instance, including tracking URL variants.
const pendingCards = new Map<string, Promise<ArrayBuffer>>();

async function sharedCard(params: NormalizedOgParams) {
  const key = JSON.stringify(params);
  const pending = pendingCards.get(key);
  if (pending) return pending;
  const render = renderOgPng(params);
  pendingCards.set(key, render);
  try {
    return await render;
  } finally {
    pendingCards.delete(key);
  }
}

export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const params = readOgParams(searchParams);

  try {
    const png = await sharedCard(params);
    return new Response(png, {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': OG_CACHE_CONTROL,
        'Content-Length': String(png.byteLength),
      },
    });
  } catch {
    return new Response('Unable to generate Open Graph image', {
      status: 500,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }
}
