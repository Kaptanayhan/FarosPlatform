import type { SecurityHashLength } from '../../core/types';

export interface SequencePreviewParams {
  prefixTemplate?: string | null;
  includeYear: boolean;
  currentNumber: number;
  suffixTemplate?: string | null;
  wrapSuffixInParentheses: boolean;
  securityHashLength?: SecurityHashLength;
}

const SAMPLE_HEX = 'A7F3C91B';

export function buildSequencePreview(params: SequencePreviewParams): string {
  const parts: string[] = [];

  const prefix = (params.prefixTemplate ?? '').trim();
  if (prefix) {
    parts.push(prefix);
  }

  if (params.includeYear) {
    parts.push(String(new Date().getFullYear()));
  }

  const safeNum = Number.isFinite(params.currentNumber) && params.currentNumber > 0
    ? Math.floor(params.currentNumber)
    : 1;
  parts.push(String(safeNum).padStart(5, '0'));

  const hashLen = params.securityHashLength ?? 0;
  if (hashLen > 0) {
    parts.push(SAMPLE_HEX.slice(0, hashLen));
  }

  const suffix = (params.suffixTemplate ?? '').trim();
  if (suffix) {
    parts.push(params.wrapSuffixInParentheses ? `(${suffix})` : suffix);
  }

  return parts.join('-');
}
