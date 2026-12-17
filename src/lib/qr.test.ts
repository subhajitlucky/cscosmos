import { describe, expect, it } from "vitest";
import {
  QR_ERROR_CORRECTION_LEVEL,
  QR_MAX_BYTE_LENGTH,
  encodeQr,
  qrSvgPath,
  renderQrSvg,
  type QrCode,
} from "./qr";

/* -------------------------------------------------------------------------- */
/*  Independent test-side reader / validator                                  */
/* -------------------------------------------------------------------------- */

const TEST_ALIGN: readonly (readonly number[])[] = [
  [],
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
  [6, 30, 54],
  [6, 32, 58],
  [6, 34, 62],
  [6, 26, 46, 66],
  [6, 26, 48, 70],
  [6, 26, 50, 74],
  [6, 30, 54, 78],
  [6, 30, 56, 82],
  [6, 30, 58, 86],
  [6, 34, 62, 90],
  [6, 28, 50, 72, 94],
  [6, 26, 50, 74, 98],
  [6, 30, 54, 78, 102],
  [6, 28, 54, 80, 106],
  [6, 32, 58, 84, 110],
  [6, 30, 58, 86, 114],
  [6, 34, 62, 90, 118],
  [6, 26, 50, 74, 98, 122],
  [6, 30, 54, 78, 102, 126],
  [6, 26, 52, 78, 104, 130],
  [6, 30, 56, 82, 108, 134],
  [6, 34, 60, 86, 112, 138],
  [6, 30, 58, 86, 114, 142],
  [6, 34, 62, 90, 118, 146],
  [6, 30, 54, 78, 102, 126, 150],
  [6, 24, 50, 76, 102, 128, 154],
  [6, 28, 54, 80, 106, 132, 158],
  [6, 32, 58, 84, 110, 136, 162],
  [6, 26, 54, 82, 110, 138, 166],
  [6, 30, 58, 86, 114, 142, 170],
];

const TEST_ECC_M = [
  10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28,
  28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28,
];
const TEST_BLOCKS_M = [
  1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25,
  26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49,
];

function totalCodewords(version: number): number {
  let modules = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const numAlign = Math.floor(version / 7) + 2;
    modules -= (25 * numAlign - 10) * numAlign - 55;
    if (version >= 7) modules -= 36;
  }
  return Math.floor(modules / 8);
}

function testMask(mask: number, x: number, y: number): boolean {
  switch (mask) {
    case 0:
      return (x + y) % 2 === 0;
    case 1:
      return y % 2 === 0;
    case 2:
      return x % 3 === 0;
    case 3:
      return (x + y) % 3 === 0;
    case 4:
      return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
    case 5:
      return ((x * y) % 2) + ((x * y) % 3) === 0;
    case 6:
      return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
    default:
      return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
  }
}

function buildFunctionMap(code: QrCode): boolean[][] {
  const { version, size } = code;
  const map: boolean[][] = Array.from({ length: size }, () =>
    new Array<boolean>(size).fill(false)
  );
  const mark = (x: number, y: number) => {
    if (x >= 0 && y >= 0 && x < size && y < size) map[y][x] = true;
  };

  for (let i = 0; i < size; i += 1) {
    mark(i, 6);
    mark(6, i);
  }

  const finderCenters: Array<[number, number]> = [
    [3, 3],
    [size - 4, 3],
    [3, size - 4],
  ];
  for (const [cx, cy] of finderCenters) {
    for (let dy = -4; dy <= 4; dy += 1) {
      for (let dx = -4; dx <= 4; dx += 1) mark(cx + dx, cy + dy);
    }
  }

  const positions = TEST_ALIGN[version] ?? [];
  const last = positions.length - 1;
  for (let i = 0; i < positions.length; i += 1) {
    for (let j = 0; j < positions.length; j += 1) {
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) continue;
      const cx = positions[i];
      const cy = positions[j];
      for (let dy = -2; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) mark(cx + dx, cy + dy);
      }
    }
  }

  // Format information (both copies) plus fixed dark module.
  for (let i = 0; i <= 5; i += 1) mark(8, i);
  mark(8, 7);
  mark(8, 8);
  mark(7, 8);
  for (let i = 9; i < 15; i += 1) mark(14 - i, 8);
  for (let i = 0; i < 8; i += 1) mark(size - 1 - i, 8);
  for (let i = 8; i < 15; i += 1) mark(8, size - 15 + i);
  mark(8, size - 8);

  if (version >= 7) {
    for (let i = 0; i < 18; i += 1) {
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      mark(a, b);
      mark(b, a);
    }
  }
  return map;
}

function readFormatBits(modules: boolean[][], copy: 0 | 1): number {
  const size = modules.length;
  let bits = 0;
  const read = (x: number, y: number, index: number) => {
    if (modules[y][x]) bits |= 1 << index;
  };
  if (copy === 0) {
    for (let i = 0; i <= 5; i += 1) read(8, i, i);
    read(8, 7, 6);
    read(8, 8, 7);
    read(7, 8, 8);
    for (let i = 9; i < 15; i += 1) read(14 - i, 8, i);
  } else {
    for (let i = 0; i < 8; i += 1) read(size - 1 - i, 8, i);
    for (let i = 8; i < 15; i += 1) read(8, size - 15 + i, i);
  }
  return bits;
}

function readVersionBits(modules: boolean[][], fromBottomLeft: boolean): number {
  const size = modules.length;
  let bits = 0;
  for (let i = 0; i < 18; i += 1) {
    const a = size - 11 + (i % 3);
    const b = Math.floor(i / 3);
    const dark = fromBottomLeft ? modules[a][b] : modules[b][a];
    if (dark) bits |= 1 << i;
  }
  return bits;
}

function gfMultiply(a: number, b: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i -= 1) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((b >>> i) & 1) * a;
  }
  return z;
}

function hasZeroSyndromes(codewords: readonly number[], eccLen: number): boolean {
  for (let i = 0; i < eccLen; i += 1) {
    let alpha = 1;
    for (let k = 0; k < i; k += 1) alpha = gfMultiply(alpha, 2);
    let value = 0;
    for (const codeword of codewords) value = gfMultiply(value, alpha) ^ codeword;
    if (value !== 0) return false;
  }
  return true;
}

function readRawCodewords(code: QrCode, mask: number): number[] {
  const { version, size, modules } = code;
  const isFunction = buildFunctionMap(code);
  const total = totalCodewords(version);
  const bytes = new Array<number>(total).fill(0);
  const limit = total * 8;
  let bitIndex = 0;

  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert += 1) {
      const upward = ((right + 1) & 2) === 0;
      const y = upward ? size - 1 - vert : vert;
      for (let j = 0; j < 2; j += 1) {
        const x = right - j;
        if (isFunction[y][x] || bitIndex >= limit) continue;
        let dark = modules[y][x];
        if (testMask(mask, x, y)) dark = !dark;
        if (dark) bytes[bitIndex >>> 3] |= 1 << (7 - (bitIndex & 7));
        bitIndex += 1;
      }
    }
  }
  expect(bitIndex).toBe(limit);
  return bytes;
}

function decodePayload(code: QrCode): string {
  const formatA = readFormatBits(code.modules, 0);
  const formatB = readFormatBits(code.modules, 1);
  expect(formatB).toBe(formatA);

  // Strip the 0x5412 XOR mask and validate the 10-bit BCH remainder.
  const unmasked = formatA ^ 0x5412;
  const data5 = unmasked >> 10;
  let rem = data5;
  for (let i = 0; i < 10; i += 1) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  expect(unmasked & 0x3ff).toBe(rem);
  expect((data5 >> 3) & 3).toBe(0); // error correction level M
  const mask = data5 & 7;
  expect(mask).toBe(code.mask);
  expect(mask).toBeGreaterThanOrEqual(0);
  expect(mask).toBeLessThanOrEqual(7);

  if (code.version >= 7) {
    const topRight = readVersionBits(code.modules, false);
    const bottomLeft = readVersionBits(code.modules, true);
    expect(bottomLeft).toBe(topRight);
    expect(topRight >> 12).toBe(code.version);
    const versionRem = topRight & 0xfff;
    let computed = code.version;
    for (let i = 0; i < 12; i += 1) computed = (computed << 1) ^ ((computed >>> 11) * 0x1f25);
    expect(versionRem).toBe(computed);
  }

  const raw = readRawCodewords(code, mask);
  const version = code.version;
  const numBlocks = TEST_BLOCKS_M[version - 1];
  const eccLen = TEST_ECC_M[version - 1];
  const total = totalCodewords(version);
  const numShortBlocks = numBlocks - (total % numBlocks);
  const shortBlockLen = Math.floor(total / numBlocks);
  const blocks = Array.from({ length: numBlocks }, (_, index) => ({
    data: [] as number[],
    ecc: [] as number[],
    dataLen: shortBlockLen - eccLen + (index < numShortBlocks ? 0 : 1),
  }));

  let cursor = 0;
  const maxDataLen = Math.max(...blocks.map((block) => block.dataLen));
  for (let i = 0; i < maxDataLen; i += 1) {
    for (const block of blocks) {
      if (i < block.dataLen) {
        block.data.push(raw[cursor]);
        cursor += 1;
      }
    }
  }
  for (let i = 0; i < eccLen; i += 1) {
    for (const block of blocks) {
      block.ecc.push(raw[cursor]);
      cursor += 1;
    }
  }
  expect(cursor).toBe(raw.length);

  for (const block of blocks) {
    expect(hasZeroSyndromes([...block.data, ...block.ecc], eccLen)).toBe(true);
  }

  const dataCodewords = blocks.flatMap((block) => block.data);
  let bitPos = 0;
  const readBits = (count: number): number => {
    let value = 0;
    for (let i = 0; i < count; i += 1) {
      const byte = dataCodewords[bitPos >>> 3];
      const bit = (byte >>> (7 - (bitPos & 7))) & 1;
      value = (value << 1) | bit;
      bitPos += 1;
    }
    return value;
  };
  expect(readBits(4)).toBe(0b0100);
  const countBits = version <= 9 ? 8 : 16;
  const length = readBits(countBits);
  const bytes = new Uint8Array(length);
  for (let i = 0; i < length; i += 1) bytes[i] = readBits(8);
  return new TextDecoder().decode(bytes);
}

function expectFinderAt(modules: boolean[][], left: number, top: number): void {
  for (let dy = 0; dy < 7; dy += 1) {
    for (let dx = 0; dx < 7; dx += 1) {
      const expected =
        dy === 0 || dy === 6 || dx === 0 || dx === 6 || (dy >= 2 && dy <= 4 && dx >= 2 && dx <= 4);
      expect(modules[top + dy][left + dx], `finder ${left},${top} offset ${dx},${dy}`).toBe(expected);
    }
  }
}

function expectTiming(modules: boolean[][], size: number): void {
  for (let i = 8; i <= size - 9; i += 1) {
    expect(modules[6][i]).toBe(i % 2 === 0);
    expect(modules[i][6]).toBe(i % 2 === 0);
  }
}

/* -------------------------------------------------------------------------- */
/*  Tests                                                                     */
/* -------------------------------------------------------------------------- */

const PORTFOLIO_URL = "https://cscosmos.vercel.app/u/ada";

describe("QR encoder (byte mode, EC level M)", () => {
  it("encodes a known simple input with correct finders, timing, format and dark module", () => {
    const code = encodeQr("hello");
    expect(code.version).toBe(1);
    expect(code.size).toBe(21);
    expect(code.ecl).toBe(QR_ERROR_CORRECTION_LEVEL);
    expect(code.modules).toHaveLength(21);
    expect(code.modules.every((row) => row.length === 21)).toBe(true);

    expectFinderAt(code.modules, 0, 0);
    expectFinderAt(code.modules, 14, 0);
    expectFinderAt(code.modules, 0, 14);

    // Separators around each finder are light.
    for (let i = 0; i < 8; i += 1) {
      expect(code.modules[7][i]).toBe(false);
      expect(code.modules[i][7]).toBe(false);
      expect(code.modules[7][20 - i]).toBe(false);
      expect(code.modules[i][13]).toBe(false);
      expect(code.modules[13][i]).toBe(false);
      expect(code.modules[20 - i][7]).toBe(false);
    }
    expectTiming(code.modules, 21);

    // Fixed dark module.
    expect(code.modules[21 - 8][8]).toBe(true);
    // Format info copies agree and decode to EC level M + the chosen mask.
    expect(readFormatBits(code.modules, 0)).toBe(readFormatBits(code.modules, 1));
    expect(decodePayload(code)).toBe("hello");
  });

  it("matches known QR reference values for format bits and version 7 info bits", () => {
    const forced = encodeQr("hello", { mask: 0 });
    expect(readFormatBits(forced.modules, 0)).toBe(0x5412);
    expect(decodePayload(forced)).toBe("hello");

    // 120 bytes fit version 7 (capacity 122) but not version 6 (capacity 106).
    const v7 = encodeQr("a".repeat(120));
    expect(v7.version).toBe(7);
    expect(v7.size).toBe(45);
    expect(readVersionBits(v7.modules, false)).toBe(0x07c94);
    expect(readVersionBits(v7.modules, true)).toBe(0x07c94);
    expect(decodePayload(v7)).toBe("a".repeat(120));
  });

  it("includes alignment patterns on versions 2 and above", () => {
    const code = encodeQr("a".repeat(20));
    expect(code.version).toBe(2);
    expect(code.size).toBe(25);
    const center = 18;
    for (let dy = -2; dy <= 2; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        const expected = Math.max(Math.abs(dx), Math.abs(dy)) !== 1;
        expect(code.modules[center + dy][center + dx]).toBe(expected);
      }
    }
    expect(decodePayload(code)).toBe("a".repeat(20));
  });

  it("auto-selects versions by UTF-8 byte length and rejects oversized payloads", () => {
    expect(encodeQr("hello").version).toBe(1);
    const urlCode = encodeQr(PORTFOLIO_URL);
    expect(PORTFOLIO_URL.length).toBeGreaterThan(26);
    expect(PORTFOLIO_URL.length).toBeLessThanOrEqual(42);
    expect(urlCode.version).toBe(3);
    expect(urlCode.size).toBe(29);

    // 20 characters, but 40 UTF-8 bytes: must not fit version 1 (14 bytes).
    const unicode = encodeQr("é".repeat(20));
    expect(unicode.version).toBe(3);
    expect(decodePayload(unicode)).toBe("é".repeat(20));

    expect(encodeQr("a".repeat(100)).version).toBe(6);
    const longer = encodeQr("a".repeat(300));
    expect(longer.version).toBeGreaterThan(10);
    expect(decodePayload(longer)).toBe("a".repeat(300));

    expect(QR_MAX_BYTE_LENGTH).toBe(2331);
    const max = encodeQr("a".repeat(QR_MAX_BYTE_LENGTH));
    expect(max.version).toBe(40);
    expect(max.size).toBe(177);
    expect(() => encodeQr("a".repeat(QR_MAX_BYTE_LENGTH + 1))).toThrow(RangeError);
    expect(() => encodeQr(123 as unknown as string)).toThrow(TypeError);
  });

  it("round-trips single-block and multi-block payloads with valid Reed-Solomon codewords", () => {
    const samples = [
      "hello",
      PORTFOLIO_URL,
      "a".repeat(60), // version 4: two blocks of different lengths
      "a".repeat(100), // version 6: four blocks
      "Mixed unicode ✓ café 🚀 ".repeat(8),
    ];
    for (const sample of samples) {
      const code = encodeQr(sample);
      expect(code.size).toBe(17 + 4 * code.version);
      expect(decodePayload(code)).toBe(sample);
    }
  });

  it("supports all eight masks deterministically and rejects invalid options", () => {
    const matrices = new Set<string>();
    for (let mask = 0; mask < 8; mask += 1) {
      const code = encodeQr(PORTFOLIO_URL, { mask });
      expect(code.mask).toBe(mask);
      expect(decodePayload(code)).toBe(PORTFOLIO_URL);
      matrices.add(code.modules.map((row) => row.map((cell) => (cell ? "1" : "0")).join("")).join("\n"));
    }
    expect(matrices.size).toBe(8);

    const a = encodeQr(PORTFOLIO_URL);
    const b = encodeQr(PORTFOLIO_URL);
    expect(a.mask).toBe(b.mask);
    expect(a.modules).toEqual(b.modules);

    expect(() => encodeQr("hello", { mask: -1 })).toThrow(RangeError);
    expect(() => encodeQr("hello", { mask: 8 })).toThrow(RangeError);
    expect(() => encodeQr("hello", { mask: 1.5 })).toThrow(RangeError);
  });

  it("renders self-contained SVG and path output with configurable quiet zone", () => {
    const code = encodeQr(PORTFOLIO_URL);
    const dimension = code.size + 8;
    const svg = renderQrSvg(PORTFOLIO_URL, {
      title: 'Portfolio "QR" <&>',
      moduleSize: 4,
    });
    expect(svg.startsWith("<svg ")).toBe(true);
    expect(svg.endsWith("</svg>")).toBe(true);
    expect(svg).toContain(`viewBox="0 0 ${dimension} ${dimension}"`);
    expect(svg).toContain(`width="${dimension * 4}"`);
    expect(svg).toContain('role="img"');
    expect(svg).toContain('shape-rendering="crispEdges"');
    expect(svg).toContain('<title>Portfolio "QR" &lt;&amp;&gt;</title>');
    expect(svg).toContain('<rect width="');
    expect(svg).toContain("<path d=\"M");
    expect(svg).not.toContain("<script");
    expect(svg).not.toContain("href=");
    expect(svg).not.toContain("javascript:");

    const path = qrSvgPath(code, { border: 4 });
    expect(path.startsWith("M4 4h7v1h-7z")).toBe(true);
    expect(path).toBe(qrSvgPath(PORTFOLIO_URL, { border: 4 }));
    expect(qrSvgPath(code, { border: 0 }).startsWith("M0 0h7v1h-7z")).toBe(true);

    const noBackground = renderQrSvg(code, { light: "none", border: 0 });
    expect(noBackground).not.toContain("<rect");
    expect(noBackground).toContain(`viewBox="0 0 ${code.size} ${code.size}"`);

    expect(() => renderQrSvg("hello", { border: -1 })).toThrow(RangeError);
    expect(() => renderQrSvg("hello", { moduleSize: 0 })).toThrow(RangeError);
  });
});
