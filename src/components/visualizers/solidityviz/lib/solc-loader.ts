/**
 * Pinned, self-hosted Solidity compiler (solc-js) loader metadata.
 *
 * The compiler bundle is served from /solc (public/solc) so CSP does not need
 * to trust binaries.soliditylang.org. Every load verifies the SHA-256 digest of
 * the fetched bytes with Web Crypto before the caller evaluates the script.
 */
export const SOLC_VERSION = 'v0.8.26+commit.8a97fa7a';
export const SOLC_URL = `/solc/soljson-${SOLC_VERSION}.js`;
// SHA-256 of public/solc/soljson-v0.8.26+commit.8a97fa7a.js
export const SOLC_SHA256 =
    'db85e5396f523cc1a53c4c4d742e204f6dcba1a05842623d73be946809e11cd6';

function bytesToHex(bytes: Uint8Array): string {
    let hex = '';
    for (const byte of bytes) {
        hex += byte.toString(16).padStart(2, '0');
    }
    return hex;
}

/**
 * Fetch the local soljson bundle and verify its integrity digest before returning
 * the source text. Throws if the bytes do not match the pinned SHA-256.
 */
export async function fetchVerifiedSolcSource(): Promise<string> {
    const response = await fetch(SOLC_URL);
    if (!response.ok) {
        throw new Error(`Failed to fetch local Solidity compiler: ${response.status}`);
    }
    const bytes = await response.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const actualSha256 = bytesToHex(new Uint8Array(digest));
    if (actualSha256 !== SOLC_SHA256) {
        throw new Error(
            `Solidity compiler integrity check failed (expected ${SOLC_SHA256}, got ${actualSha256})`,
        );
    }
    return new TextDecoder().decode(bytes);
}

export class SolcLoader {
    constructor() { }

    public static async loadCompilerVersion(version: string = SOLC_VERSION): Promise<string> {
        if (version !== SOLC_VERSION) {
            throw new Error(
                `Unsupported Solidity compiler version "${version}". Only pinned ${SOLC_VERSION} is bundled.`,
            );
        }
        // Same-origin URL; callers must fetchVerifiedSolcSource() before evaluating.
        return SOLC_URL;
    }
}
