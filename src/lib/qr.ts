/**
 * Dependency-free QR Code encoder (ISO/IEC 18004).
 *
 * Scope: byte mode (UTF-8), error correction level M, versions 1–40 selected
 * automatically for the encoded payload length. Includes Reed-Solomon error
 * correction, all eight data masks with standard penalty scoring, format and
 * version information bits, and SVG rendering helpers. No network or external
 * dependencies are used, and the module is SSR-safe.
 */

export const QR_ERROR_CORRECTION_LEVEL = "M" as const;
export type QrErrorCorrectionLevel = typeof QR_ERROR_CORRECTION_LEVEL;

/** Maximum raw byte payload that fits in version 40 at error correction level M. */
export const QR_MAX_BYTE_LENGTH = 2331;

const QR_ECL_FORMAT_BITS: Record<QrErrorCorrectionLevel, number> = { M: 0 };

/** Error correction codewords per block, indexed by version (1–40). */
const ECC_CODEWORDS_PER_BLOCK: Record<QrErrorCorrectionLevel, readonly number[]> = {
  M: [
    -1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28,
    28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28,
  ],
};

/** Number of error correction blocks, indexed by version (1–40). */
const NUM_ERROR_CORRECTION_BLOCKS: Record<QrErrorCorrectionLevel, readonly number[]> = {
  M: [
    -1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21,
    23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49,
  ],
};

/** Alignment pattern center coordinates, indexed by version (0 unused, 1 = none). */
const ALIGNMENT_PATTERN_POSITIONS: readonly (readonly number[])[] = [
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

export interface QrCode {
  version: number;
  /** Modules per side, excluding any quiet zone. */
  size: number;
  ecl: QrErrorCorrectionLevel;
  /** Mask pattern (0–7) applied to the encoding region. */
  mask: number;
  /** modules[row][col] — true is dark. */
  modules: boolean[][];
}

export interface QrEncodeOptions {
  /** Force one of the 8 mask patterns (0–7). Omit to pick the lowest-penalty mask. */
  mask?: number;
}

export interface QrSvgOptions {
  /** Quiet zone width in modules. Defaults to 4 (the QR specification minimum). */
  border?: number;
  /** Fill colour for dark modules. Defaults to "#000000". */
  dark?: string;
  /** Background fill colour. Use "none" to omit the background rect. Defaults to "#ffffff". */
  light?: string;
  /** Optional <title> content, also used as the default aria-label. */
  title?: string;
  /** Accessible name for the SVG. Defaults to title or "QR code". */
  ariaLabel?: string;
  /** Pixel size used for the SVG width/height attributes. Defaults to 8. */
  moduleSize?: number;
}

function getNumRawDataModules(version: number): number {
  let result = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const numAlign = Math.floor(version / 7) + 2;
    result -= (25 * numAlign - 10) * numAlign - 55;
    if (version >= 7) result -= 36;
  }
  return result;
}

function getNumDataCodewords(version: number): number {
  return (
    Math.floor(getNumRawDataModules(version) / 8) -
    ECC_CODEWORDS_PER_BLOCK[QR_ERROR_CORRECTION_LEVEL][version]! *
      NUM_ERROR_CORRECTION_BLOCKS[QR_ERROR_CORRECTION_LEVEL][version]!
  );
}

function getTotalCodewords(version: number): number {
  return Math.floor(getNumRawDataModules(version) / 8);
}

function getCharacterCountBits(version: number): number {
  return version <= 9 ? 8 : 16;
}

function byteCapacityForVersion(version: number): number {
  const countBits = getCharacterCountBits(version);
  const capacityBits = getNumDataCodewords(version) * 8;
  const maxPayloadBits = capacityBits - 4 - countBits;
  if (maxPayloadBits < 0) return 0;
  let maxBytes = Math.floor(maxPayloadBits / 8);
  if (version <= 9) maxBytes = Math.min(maxBytes, 255);
  return maxBytes;
}

function chooseVersion(byteLength: number): number {
  for (let version = 1; version <= 40; version += 1) {
    if (byteLength <= byteCapacityForVersion(version)) return version;
  }
  throw new RangeError("Text is too long to fit in a QR code at error correction level M.");
}

/* --------------------------------- BCH bits -------------------------------- */

function computeFormatBits(mask: number): number {
  const data = (QR_ECL_FORMAT_BITS[QR_ERROR_CORRECTION_LEVEL] << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i += 1) {
    rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function computeVersionBits(version: number): number {
  let rem = version;
  for (let i = 0; i < 12; i += 1) {
    rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
  }
  return (version << 12) | rem;
}

/* ----------------------------- Reed-Solomon GF ---------------------------- */

function gfMultiply(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i -= 1) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}

function reedSolomonComputeDivisor(degree: number): number[] {
  const result = new Array<number>(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i += 1) {
    for (let j = 0; j < degree; j += 1) {
      result[j] = gfMultiply(result[j]!, root);
      if (j + 1 < degree) result[j] = result[j]! ^ result[j + 1]!;
    }
    root = gfMultiply(root, 0x02);
  }
  return result;
}

function reedSolomonComputeRemainder(
  data: readonly number[],
  divisor: readonly number[]
): number[] {
  const result = new Array<number>(divisor.length).fill(0);
  for (const b of data) {
    const factor = b ^ (result.shift() ?? 0);
    result.push(0);
    for (let i = 0; i < divisor.length; i += 1) {
      result[i] = result[i]! ^ gfMultiply(divisor[i]!, factor);
    }
  }
  return result;
}

/** Split data codewords into RS blocks, append ECC, and interleave per the QR spec. */
function addEccAndInterleave(data: readonly number[], version: number): number[] {
  const numBlocks = NUM_ERROR_CORRECTION_BLOCKS[QR_ERROR_CORRECTION_LEVEL][version]!;
  const blockEccLen = ECC_CODEWORDS_PER_BLOCK[QR_ERROR_CORRECTION_LEVEL][version]!;
  const rawCodewords = getTotalCodewords(version);
  const numShortBlocks = numBlocks - (rawCodewords % numBlocks);
  const shortBlockLen = Math.floor(rawCodewords / numBlocks);
  const divisor = reedSolomonComputeDivisor(blockEccLen);

  const blocks: { data: number[]; ecc: number[] }[] = [];
  let offset = 0;
  for (let i = 0; i < numBlocks; i += 1) {
    const dataLen = shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1);
    const blockData = data.slice(offset, offset + dataLen);
    offset += dataLen;
    blocks.push({ data: blockData, ecc: reedSolomonComputeRemainder(blockData, divisor) });
  }

  const result: number[] = [];
  const maxDataLen = shortBlockLen - blockEccLen + 1;
  for (let i = 0; i < maxDataLen; i += 1) {
    for (const block of blocks) {
      if (i < block.data.length) result.push(block.data[i]!);
    }
  }
  for (let i = 0; i < blockEccLen; i += 1) {
    for (const block of blocks) {
      result.push(block.ecc[i]!);
    }
  }
  return result;
}

/* ------------------------------ Data encoding ------------------------------ */

function buildDataCodewords(bytes: Uint8Array, version: number): number[] {
  const capacityBits = getNumDataCodewords(version) * 8;
  const countBits = getCharacterCountBits(version);
  const bits: number[] = [];

  const appendBits = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1);
  };

  // Byte mode indicator 0100, character count, then 8-bit payload bytes.
  appendBits(0b0100, 4);
  appendBits(bytes.length, countBits);
  for (const byte of bytes) appendBits(byte, 8);

  // Terminator (up to four zero bits), then pad to a byte boundary.
  const terminator = Math.min(4, capacityBits - bits.length);
  for (let i = 0; i < terminator; i += 1) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let value = 0;
    for (let j = 0; j < 8; j += 1) value = (value << 1) | bits[i + j]!;
    codewords.push(value);
  }

  // Pad codewords alternate 0xEC / 0x11.
  const totalData = getNumDataCodewords(version);
  for (let pad = 0; codewords.length < totalData; pad += 1) {
    codewords.push((pad & 1) === 0 ? 0xec : 0x11);
  }
  return codewords;
}

/* --------------------------------- Masking --------------------------------- */

function maskCondition(mask: number, x: number, y: number): boolean {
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
    case 7:
      return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
    default:
      throw new RangeError("Mask pattern must be an integer between 0 and 7.");
  }
}

function computePenalty(modules: readonly boolean[][]): number {
  const size = modules.length;
  let penalty = 0;

  // Rule 1: runs of five or more same-coloured modules in a row or column.
  for (let y = 0; y < size; y += 1) {
    let runColor = modules[y]![0]!;
    let runLen = 1;
    for (let x = 1; x < size; x += 1) {
      const current = modules[y]![x]!;
      if (current === runColor) {
        runLen += 1;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = current;
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }
  for (let x = 0; x < size; x += 1) {
    let runColor = modules[0]![x]!;
    let runLen = 1;
    for (let y = 1; y < size; y += 1) {
      const current = modules[y]![x]!;
      if (current === runColor) {
        runLen += 1;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = current;
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  // Rule 2: 2x2 blocks of the same colour.
  for (let y = 0; y < size - 1; y += 1) {
    for (let x = 0; x < size - 1; x += 1) {
      const color = modules[y]![x]!;
      if (
        modules[y]![x + 1] === color &&
        modules[y + 1]![x] === color &&
        modules[y + 1]![x + 1] === color
      ) {
        penalty += 3;
      }
    }
  }

  // Rule 3: 1:1:3:1:1 dark/light pattern with four light modules on either side.
  const finderLikeA = [true, false, true, true, true, false, true, false, false, false, false];
  const finderLikeB = [false, false, false, false, true, false, true, true, true, false, true];
  const matchesAt = (line: readonly boolean[], start: number, pattern: readonly boolean[]) => {
    for (let i = 0; i < pattern.length; i += 1) {
      if (line[start + i] !== pattern[i]) return false;
    }
    return true;
  };
  const scanLine = (line: readonly boolean[]) => {
    // Pad with light modules so patterns at the symbol edge are counted like the quiet zone.
    const padded = new Array<boolean>(line.length + 8).fill(false);
    for (let i = 0; i < line.length; i += 1) padded[i + 4] = line[i]!;
    for (let i = 0; i <= padded.length - 11; i += 1) {
      if (matchesAt(padded, i, finderLikeA) || matchesAt(padded, i, finderLikeB)) {
        penalty += 40;
      }
    }
  };
  for (let y = 0; y < size; y += 1) scanLine(modules[y]!);
  for (let x = 0; x < size; x += 1) {
    const column = new Array<boolean>(size);
    for (let y = 0; y < size; y += 1) column[y] = modules[y]![x]!;
    scanLine(column);
  }

  // Rule 4: balance of dark and light modules.
  let dark = 0;
  for (const row of modules) {
    for (const cell of row) if (cell) dark += 1;
  }
  const total = size * size;
  penalty += Math.floor(Math.abs(dark * 20 - total * 10) / total) * 10;

  return penalty;
}

/* ------------------------------ Matrix assembly ---------------------------- */

interface MatrixBuildResult {
  modules: boolean[][];
  mask: number;
}

function drawFormatBitsOn(
  set: (x: number, y: number, dark: boolean) => void,
  size: number,
  mask: number
): void {
  const bits = computeFormatBits(mask);
  const bit = (index: number) => ((bits >>> index) & 1) !== 0;

  // First copy around the top-left finder.
  for (let i = 0; i <= 5; i += 1) set(8, i, bit(i));
  set(8, 7, bit(6));
  set(8, 8, bit(7));
  set(7, 8, bit(8));
  for (let i = 9; i < 15; i += 1) set(14 - i, 8, bit(i));

  // Second copy split across the bottom-left and top-right finders.
  for (let i = 0; i < 8; i += 1) set(size - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i += 1) set(8, size - 15 + i, bit(i));

  // Fixed dark module.
  set(8, size - 8, true);
}

function buildQrMatrix(
  version: number,
  codewords: readonly number[],
  forcedMask?: number
): MatrixBuildResult {
  const size = version * 4 + 17;
  const modules: boolean[][] = Array.from({ length: size }, () =>
    new Array<boolean>(size).fill(false)
  );
  const isFunction: boolean[][] = Array.from({ length: size }, () =>
    new Array<boolean>(size).fill(false)
  );

  const setFunction = (x: number, y: number, dark: boolean) => {
    modules[y]![x] = dark;
    isFunction[y]![x] = true;
  };

  // Timing patterns.
  for (let i = 0; i < size; i += 1) {
    setFunction(6, i, i % 2 === 0);
    setFunction(i, 6, i % 2 === 0);
  }

  // Finder patterns plus separators.
  const drawFinder = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy += 1) {
      for (let dx = -4; dx <= 4; dx += 1) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || x >= size || y < 0 || y >= size) continue;
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        setFunction(x, y, dist !== 2 && dist !== 4);
      }
    }
  };
  drawFinder(3, 3);
  drawFinder(size - 4, 3);
  drawFinder(3, size - 4);

  // Alignment patterns.
  const alignPositions = ALIGNMENT_PATTERN_POSITIONS[version]!;
  const lastAlign = alignPositions.length - 1;
  for (let i = 0; i < alignPositions.length; i += 1) {
    for (let j = 0; j < alignPositions.length; j += 1) {
      if (
        (i === 0 && j === 0) ||
        (i === 0 && j === lastAlign) ||
        (i === lastAlign && j === 0)
      ) {
        continue;
      }
      const cx = alignPositions[i]!;
      const cy = alignPositions[j]!;
      for (let dy = -2; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          setFunction(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }
  }

  // Format bits placeholder (marks those modules as function modules before data placement).
  drawFormatBitsOn(setFunction, size, 0);

  // Version information (versions 7 and above).
  if (version >= 7) {
    const bits = computeVersionBits(version);
    for (let i = 0; i < 18; i += 1) {
      const dark = ((bits >>> i) & 1) !== 0;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFunction(a, b, dark);
      setFunction(b, a, dark);
    }
  }

  // Zigzag data placement: rightmost column pair upward, next pair downward, skipping column 6.
  let bitIndex = 0;
  const dataBitLength = codewords.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert += 1) {
      const upward = ((right + 1) & 2) === 0;
      const y = upward ? size - 1 - vert : vert;
      for (let j = 0; j < 2; j += 1) {
        const x = right - j;
        if (!isFunction[y]![x] && bitIndex < dataBitLength) {
          modules[y]![x] = ((codewords[bitIndex >>> 3]! >>> (7 - (bitIndex & 7))) & 1) !== 0;
          bitIndex += 1;
        }
      }
    }
  }

  if (forcedMask !== undefined) {
    if (!Number.isInteger(forcedMask) || forcedMask < 0 || forcedMask > 7) {
      throw new RangeError("Mask pattern must be an integer between 0 and 7.");
    }
  }

  const candidateMasks: number[] = [];
  for (let mask = 0; mask < 8; mask += 1) {
    if (forcedMask === undefined || forcedMask === mask) candidateMasks.push(mask);
  }

  let bestModules: boolean[][] | null = null;
  let bestMask = 0;
  let bestPenalty = Number.POSITIVE_INFINITY;

  for (const mask of candidateMasks) {
    const candidate = modules.map((row) => row.slice());
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (!isFunction[y]![x] && maskCondition(mask, x, y)) {
          candidate[y]![x] = !candidate[y]![x];
        }
      }
    }
    drawFormatBitsOn(
      (x, y, dark) => {
        candidate[y]![x] = dark;
      },
      size,
      mask
    );
    const penalty = computePenalty(candidate);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMask = mask;
      bestModules = candidate;
    }
  }

  return { modules: bestModules!, mask: bestMask };
}

/* --------------------------------- Public API ------------------------------ */

/**
 * Encode `text` as a QR Code in byte mode (UTF-8) at error correction level M.
 * The smallest version (1–40) that fits the payload is selected automatically.
 */
export function encodeQr(text: string, options: QrEncodeOptions = {}): QrCode {
  if (typeof text !== "string") {
    throw new TypeError("QR text must be a string.");
  }
  const forcedMask = options.mask;
  if (forcedMask !== undefined) {
    if (!Number.isInteger(forcedMask) || forcedMask < 0 || forcedMask > 7) {
      throw new RangeError("Mask pattern must be an integer between 0 and 7.");
    }
  }

  const bytes = new TextEncoder().encode(text);
  const version = chooseVersion(bytes.length);
  const dataCodewords = buildDataCodewords(bytes, version);
  const codewords = addEccAndInterleave(dataCodewords, version);
  const { modules, mask } = buildQrMatrix(version, codewords, forcedMask);

  return {
    version,
    size: version * 4 + 17,
    ecl: QR_ERROR_CORRECTION_LEVEL,
    mask,
    modules,
  };
}

function resolveBorder(border: number | undefined): number {
  if (border === undefined) return 4;
  if (!Number.isInteger(border) || border < 0 || border > 64) {
    throw new RangeError("QR border must be an integer between 0 and 64 modules.");
  }
  return border;
}

function resolveInput(input: string | QrCode, options: { mask?: number } = {}): QrCode {
  if (typeof input === "string") return encodeQr(input, { mask: options.mask });
  return input;
}

/**
 * Build compact SVG path data for the dark modules of a QR code. The optional
 * border offsets the path by `border` modules (default 4) so callers can embed
 * it in an SVG with a `0 0 (size + 2*border)` viewBox.
 */
export function qrSvgPath(
  input: string | QrCode,
  options: { border?: number; mask?: number } = {}
): string {
  const code = resolveInput(input, options);
  const border = resolveBorder(options.border);
  const parts: string[] = [];
  for (let y = 0; y < code.size; y += 1) {
    let x = 0;
    while (x < code.size) {
      if (!code.modules[y]![x]) {
        x += 1;
        continue;
      }
      let run = 1;
      while (x + run < code.size && code.modules[y]![x + run]) run += 1;
      parts.push(`M${x + border} ${y + border}h${run}v1h-${run}z`);
      x += run;
    }
  }
  return parts.join("");
}

function escapeXmlAttribute(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeXmlText(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Render a complete, self-contained SVG document/string for a QR code. */
export function renderQrSvg(input: string | QrCode, options: QrSvgOptions = {}): string {
  const code = resolveInput(input);
  const border = resolveBorder(options.border);
  const dark = options.dark ?? "#000000";
  const light = options.light ?? "#ffffff";
  const moduleSize = options.moduleSize ?? 8;
  if (!Number.isFinite(moduleSize) || moduleSize <= 0) {
    throw new RangeError("QR moduleSize must be a positive number.");
  }

  const dimension = code.size + border * 2;
  const pixelSize = Math.ceil(dimension * moduleSize);
  const ariaLabel = options.ariaLabel ?? options.title ?? "QR code";
  const path = qrSvgPath(code, { border });

  const pieces: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dimension} ${dimension}" width="${pixelSize}" height="${pixelSize}" role="img" aria-label="${escapeXmlAttribute(ariaLabel)}" shape-rendering="crispEdges">`,
  ];
  if (options.title) pieces.push(`<title>${escapeXmlText(options.title)}</title>`);
  if (light !== "none") {
    pieces.push(
      `<rect width="${dimension}" height="${dimension}" fill="${escapeXmlAttribute(light)}"/>`
    );
  }
  pieces.push(`<path d="${path}" fill="${escapeXmlAttribute(dark)}"/>`);
  pieces.push("</svg>");
  return pieces.join("");
}
