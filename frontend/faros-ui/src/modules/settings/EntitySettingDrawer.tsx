import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type {
  DocumentSequence,
  EntitySetting,
  EntitySettingPayload,
} from '../../core/types';

interface EntitySettingDrawerProps {
  initialItem: EntitySetting | null;
  sequences: DocumentSequence[];
  onClose: () => void;
  onSave: (payload: EntitySettingPayload, existingOid?: string) => Promise<void>;
}

const SUGGESTED_TYPES = [
  'FarosCORE.GoogleFolders',
  'FarosCore.DocumentSequence',
  'FarosCORE.ApplicationUser',
];

export function EntitySettingDrawer({
  initialItem,
  sequences,
  onClose,
  onSave,
}: EntitySettingDrawerProps) {
  const [targetTypeFullName, setTargetTypeFullName] = useState(
    initialItem?.TargetTypeFullName ?? ''
  );
  const [enableAutoNumbering, setEnableAutoNumbering] = useState(
    initialItem ? Boolean(initialItem.EnableAutoNumbering) : true
  );
  const [documentSequenceOid, setDocumentSequenceOid] = useState(
    initialItem
      ? initialItem.DocumentSequence?.Oid ?? initialItem.DocumentSequenceOid ?? ''
      : sequences[0]?.Oid ?? ''
  );
  const [enableGoogleDrive, setEnableGoogleDrive] = useState(
    Boolean(initialItem?.EnableGoogleDrive)
  );
  const [enableTaskTracking, setEnableTaskTracking] = useState(
    Boolean(initialItem?.EnableTaskTracking)
  );
  const [hasDynamicContent, setHasDynamicContent] = useState(
    Boolean(initialItem?.HasDynamicContent)
  );
  const [mappedRazorComponent, setMappedRazorComponent] = useState(
    initialItem?.MappedRazorComponent ?? ''
  );
  const [isActive, setIsActive] = useState(initialItem?.IsActive ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!targetTypeFullName.trim()) {
      setError('Hedef tablo tam adı (TargetTypeFullName) zorunludur.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload: EntitySettingPayload = {
        TargetTypeFullName: targetTypeFullName.trim(),
        EnableAutoNumbering: enableAutoNumbering,
        EnableGoogleDrive: enableGoogleDrive,
        EnableTaskTracking: enableTaskTracking,
        HasDynamicContent: hasDynamicContent,
        MappedRazorComponent: hasDynamicContent
          ? mappedRazorComponent.trim()
          : '',
        IsActive: isActive,
      };

      if (enableAutoNumbering && documentSequenceOid) {
        payload['DocumentSequence@odata.bind'] = `DocumentSequence(${documentSequenceOid})`;
        payload.DocumentSequenceOid = documentSequenceOid;
      } else {
        payload.DocumentSequenceOid = null;
      }

      await onSave(payload, initialItem?.Oid);
      onClose();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Kayıt kaydedilirken bir hata oluştu.'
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
              {initialItem ? 'Nesne Ayarını Düzenle' : 'Yeni Nesne Ayarı'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              EntitySetting OData v4 yapılandırması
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
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="targetTypeFullName"
              className="block text-sm font-medium text-slate-700"
            >
              Hedef Tablo (TargetTypeFullName)
            </label>
            <input
              id="targetTypeFullName"
              type="text"
              required
              value={targetTypeFullName}
              onChange={(e) => setTargetTypeFullName(e.target.value)}
              placeholder="Örn: FarosCORE.GoogleFolders"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {SUGGESTED_TYPES.map((typeName) => (
                <button
                  key={typeName}
                  type="button"
                  onClick={() => setTargetTypeFullName(typeName)}
                  className="text-[11px] font-mono text-slate-600 hover:text-blue-700 bg-slate-100 hover:bg-blue-50 px-2 py-1 rounded transition-colors"
                >
                  {typeName}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={enableAutoNumbering}
                onChange={(e) => setEnableAutoNumbering(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <div>
                <div className="text-sm font-medium text-slate-800">
                  Otomatik Numaratör (EnableAutoNumbering)
                </div>
                <div className="text-xs text-slate-500">
                  Kayıt oluşturulurken bağlı numaratör şablonundan kod üretir.
                </div>
              </div>
            </label>

            {enableAutoNumbering && (
              <div className="pl-7 space-y-1.5">
                <label
                  htmlFor="documentSequenceSelect"
                  className="block text-xs font-medium text-slate-600"
                >
                  Numaratör Şablonu (DocumentSequence)
                </label>
                <select
                  id="documentSequenceSelect"
                  value={documentSequenceOid}
                  onChange={(e) => setDocumentSequenceOid(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                >
                  <option value="">Şablon seçiniz...</option>
                  {sequences.map((seq) => (
                    <option key={seq.Oid} value={seq.Oid}>
                      {seq.SequenceName} ({seq.PrefixTemplate || 'No Prefix'})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={enableGoogleDrive}
                onChange={(e) => setEnableGoogleDrive(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <div>
                <div className="text-sm font-medium text-slate-800">
                  Google Drive Entegrasyonu
                </div>
                <div className="text-xs text-slate-500">
                  Kayıtlar için Google Drive klasör ağacı bağlar.
                </div>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={enableTaskTracking}
                onChange={(e) => setEnableTaskTracking(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <div>
                <div className="text-sm font-medium text-slate-800">
                  İş Takibi (Task Tracking)
                </div>
                <div className="text-xs text-slate-500">
                  Bu nesne türünde görev ve takip akışını etkinleştirir.
                </div>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={hasDynamicContent}
                onChange={(e) => setHasDynamicContent(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <div>
                <div className="text-sm font-medium text-slate-800">
                  Dinamik İçerik (Custom UI)
                </div>
                <div className="text-xs text-slate-500">
                  Özel bileşen eşleştirmesi (MappedRazorComponent) tanımlar.
                </div>
              </div>
            </label>

            {hasDynamicContent && (
              <div className="pl-7 space-y-1.5">
                <label
                  htmlFor="mappedComponent"
                  className="block text-xs font-medium text-slate-600"
                >
                  Eşleşen UI Bileşeni
                </label>
                <input
                  id="mappedComponent"
                  type="text"
                  value={mappedRazorComponent}
                  onChange={(e) => setMappedRazorComponent(e.target.value)}
                  placeholder="Örn: CustomOrderPanel"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>
            )}

            <label className="flex items-center gap-3 pt-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-slate-800">Kayıt Aktif</span>
            </label>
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
