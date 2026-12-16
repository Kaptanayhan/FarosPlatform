import { useMemo, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type {
  DocumentSequence,
  DocumentSequencePayload,
  SecurityHashLength,
} from '../../core/types';
import { buildSequencePreview } from './sequencePreview';

interface DocumentSequenceDrawerProps {
  initialItem: DocumentSequence | null;
  onClose: () => void;
  onSave: (
    payload: DocumentSequencePayload,
    existingOid?: string
  ) => Promise<void>;
}

const HASH_OPTIONS: { value: SecurityHashLength; label: string }[] = [
  { value: 0, label: 'Yok (0)' },
  { value: 4, label: 'Kısa (4 Hane)' },
  { value: 6, label: 'Orta (6 Hane)' },
  { value: 8, label: 'Uzun (8 Hane)' },
];

export function DocumentSequenceDrawer({
  initialItem,
  onClose,
  onSave,
}: DocumentSequenceDrawerProps) {
  const [sequenceName, setSequenceName] = useState(
    initialItem?.SequenceName ?? ''
  );
  const [targetTypeFullName, setTargetTypeFullName] = useState(
    initialItem?.TargetTypeFullName ?? ''
  );
  const [targetProperty, setTargetProperty] = useState(
    initialItem?.TargetProperty ?? 'RefCode'
  );
  const [prefixTemplate, setPrefixTemplate] = useState(
    initialItem ? initialItem.PrefixTemplate ?? '' : 'TKL'
  );
  const [suffixTemplate, setSuffixTemplate] = useState(
    initialItem?.SuffixTemplate ?? ''
  );
  const [currentNumber, setCurrentNumber] = useState(
    initialItem?.CurrentNumber ?? 1
  );
  const [includeYear, setIncludeYear] = useState(
    initialItem ? Boolean(initialItem.IncludeYear) : true
  );
  const [wrapSuffixInParentheses, setWrapSuffixInParentheses] = useState(
    initialItem ? Boolean(initialItem.WrapSuffixInParentheses) : true
  );
  const [securityHashLength, setSecurityHashLength] =
    useState<SecurityHashLength>(initialItem?.SecurityHashLength ?? 0);
  const [dynamicPrefixField, setDynamicPrefixField] = useState(
    initialItem?.DynamicPrefixField ?? ''
  );
  const [dynamicSuffixField, setDynamicSuffixField] = useState(
    initialItem?.DynamicSuffixField ?? ''
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const livePreview = useMemo(
    () =>
      buildSequencePreview({
        prefixTemplate,
        includeYear,
        currentNumber,
        suffixTemplate,
        wrapSuffixInParentheses,
        securityHashLength,
      }),
    [
      prefixTemplate,
      includeYear,
      currentNumber,
      suffixTemplate,
      wrapSuffixInParentheses,
      securityHashLength,
    ]
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!sequenceName.trim() || !targetTypeFullName.trim()) {
      setError('Tanım Adı ve Hedef Tablo alanları zorunludur.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload: DocumentSequencePayload = {
        SequenceName: sequenceName.trim(),
        TargetTypeFullName: targetTypeFullName.trim(),
        TargetProperty: targetProperty.trim() || 'RefCode',
        CurrentNumber: Math.max(1, Number(currentNumber) || 1),
        IncludeYear: includeYear,
        PrefixTemplate: prefixTemplate.trim(),
        SuffixTemplate: suffixTemplate.trim(),
        WrapSuffixInParentheses: wrapSuffixInParentheses,
        DynamicPrefixField: dynamicPrefixField.trim(),
        DynamicSuffixField: dynamicSuffixField.trim(),
        SecurityHashLength: securityHashLength,
        IsActive: true,
      };
      await onSave(payload, initialItem?.Oid);
      onClose();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Numaratör şablonu kaydedilemedi.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-lg bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
        <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              {initialItem ? 'Numaratör Şablonunu Düzenle' : 'Yeni Numaratör Şablonu'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              DocumentSequence · Canlı Format Önizleme
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Live Sequence Preview Box */}
          <div className="rounded-xl border border-slate-200 bg-slate-950 p-4 text-white">
            <div className="text-[11px] font-medium text-slate-400">
              Canlı Kod Önizlemesi
            </div>
            <div className="mt-1.5 font-mono text-xl font-semibold tracking-wide text-blue-400 tabular-nums break-all">
              {livePreview}
            </div>
            <div className="mt-2 text-xs text-slate-400">
              Hedef Kolon: <span className="font-mono text-slate-300">{targetProperty || 'RefCode'}</span>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label
                htmlFor="seqName"
                className="block text-sm font-medium text-slate-700"
              >
                Numaratör Tanım Adı
              </label>
              <input
                id="seqName"
                type="text"
                required
                value={sequenceName}
                onChange={(e) => setSequenceName(e.target.value)}
                placeholder="Örn: Teklif Numaratörü"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="seqTargetType"
                className="block text-sm font-medium text-slate-700"
              >
                Hedef Tablo (TargetTypeFullName)
              </label>
              <input
                id="seqTargetType"
                type="text"
                required
                value={targetTypeFullName}
                onChange={(e) => setTargetTypeFullName(e.target.value)}
                placeholder="FarosCORE.Offer"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="seqTargetProp"
                className="block text-sm font-medium text-slate-700"
              >
                Hedef Kolon (TargetProperty)
              </label>
              <input
                id="seqTargetProp"
                type="text"
                value={targetProperty}
                onChange={(e) => setTargetProperty(e.target.value)}
                placeholder="RefCode"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="seqPrefix"
                className="block text-sm font-medium text-slate-700"
              >
                Sabit Önek (PrefixTemplate)
              </label>
              <input
                id="seqPrefix"
                type="text"
                value={prefixTemplate}
                onChange={(e) => setPrefixTemplate(e.target.value)}
                placeholder="Örn: TKL"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="seqNumber"
                className="block text-sm font-medium text-slate-700"
              >
                Sıradaki Numara (CurrentNumber)
              </label>
              <input
                id="seqNumber"
                type="number"
                min={1}
                value={currentNumber}
                onChange={(e) => setCurrentNumber(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="seqSuffix"
                className="block text-sm font-medium text-slate-700"
              >
                Sabit Sonek (SuffixTemplate)
              </label>
              <input
                id="seqSuffix"
                type="text"
                value={suffixTemplate}
                onChange={(e) => setSuffixTemplate(e.target.value)}
                placeholder="Örn: DRAFT"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="seqHash"
                className="block text-sm font-medium text-slate-700"
              >
                Güvenlik Hash Uzunluğu
              </label>
              <select
                id="seqHash"
                value={securityHashLength}
                onChange={(e) =>
                  setSecurityHashLength(Number(e.target.value) as SecurityHashLength)
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              >
                {HASH_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={includeYear}
                onChange={(e) => setIncludeYear(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-slate-800">
                Yıl Dahil Edilsin (IncludeYear)
              </span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={wrapSuffixInParentheses}
                onChange={(e) => setWrapSuffixInParentheses(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-slate-800">
                Soneki Parantez İçinde Göster (Örn: (DRAFT))
              </span>
            </label>
          </div>

          <div className="border-t border-slate-100 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="dynPrefix"
                className="block text-xs font-medium text-slate-600"
              >
                Dinamik Önek Alanı (Opsiyonel)
              </label>
              <input
                id="dynPrefix"
                type="text"
                value={dynamicPrefixField}
                onChange={(e) => setDynamicPrefixField(e.target.value)}
                placeholder="Örn: CityCode"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="dynSuffix"
                className="block text-xs font-medium text-slate-600"
              >
                Dinamik Sonek Alanı (Opsiyonel)
              </label>
              <input
                id="dynSuffix"
                type="text"
                value={dynamicSuffixField}
                onChange={(e) => setDynamicSuffixField(e.target.value)}
                placeholder="Örn: Status"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>
        </form>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700"
          >
            İptal
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={(e) => void handleSubmit(e as unknown as FormEvent)}
            className="rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 px-4 py-2 text-sm font-medium text-white"
          >
            {saving ? 'Kaydediliyor...' : initialItem ? 'Güncelle' : 'Oluştur'}
          </button>
        </div>
      </div>
    </div>
  );
}
