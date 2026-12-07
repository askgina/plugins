import { Function } from "effect";

import { sha256Hex } from "../packages/evals/src/canonical-json";

export type PublicSourceAssetKind = "woff2" | "webp" | "png" | "jpeg" | "ico";

export type PublicSourceAsset = {
  readonly path: string;
  readonly sha256: string;
  readonly bytes: number;
  readonly kind: PublicSourceAssetKind;
};

const SHA_256 = /^[a-f0-9]{64}$/u;
const WOFF2_SIGNATURE = [0x77, 0x4f, 0x46, 0x32] as const;
const WEBP_RIFF = [0x52, 0x49, 0x46, 0x46] as const;
const WEBP_FOURCC = [0x57, 0x45, 0x42, 0x50] as const;

export const PUBLIC_SOURCE_ASSETS: readonly PublicSourceAsset[] = [
  // User-provided ChatGPT LP screenshots, reviewed for public documentation.
  {
    path: "docs/images/product/chatgpt-lp-positions.jpg",
    sha256: "2b8bc32a185d514404a93da1f0aaff2574a95cd4901de11a16e5203e01669db2",
    bytes: 344918,
    kind: "jpeg",
  },
  {
    path: "docs/images/product/chatgpt-lp-position-detail.jpg",
    sha256: "96fae721387e019793f3ad86beb05d5b0d4feebf9bb2ef0f8fffd6cd31a8b907",
    bytes: 287423,
    kind: "jpeg",
  },
];

export const isAttestedPublicSourceAsset: {
  (bytes: Uint8Array, inventory?: readonly PublicSourceAsset[]): (label: string) => boolean;
  (label: string, bytes: Uint8Array, inventory?: readonly PublicSourceAsset[]): boolean;
} = Function.dual(
  (args) => typeof args[0] === "string",
  (
    label: string,
    bytes: Uint8Array,
    inventory: readonly PublicSourceAsset[] = PUBLIC_SOURCE_ASSETS,
  ): boolean => {
    const asset = inventory.find((item) => item.path === label);
    if (asset === undefined) return false;
    if (bytes.length !== asset.bytes || !SHA_256.test(asset.sha256)) return false;
    if (sha256Hex(bytes) !== asset.sha256) return false;
    if (asset.kind === "woff2") {
      return bytes.length >= 4 && WOFF2_SIGNATURE.every((value, index) => bytes[index] === value);
    }
    if (asset.kind === "webp") {
      return (
        bytes.length >= 12 &&
        WEBP_RIFF.every((value, index) => bytes[index] === value) &&
        WEBP_FOURCC.every((value, index) => bytes[8 + index] === value)
      );
    }
    if (asset.kind === "jpeg") {
      return bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    }
    if (asset.kind === "png") {
      return (
        bytes.length >= 8 &&
        [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every(
          (value, index) => bytes[index] === value,
        )
      );
    }
    return (
      bytes.length >= 4 && bytes[0] === 0 && bytes[1] === 0 && bytes[2] === 1 && bytes[3] === 0
    );
  },
);
