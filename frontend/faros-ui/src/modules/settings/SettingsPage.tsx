import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { apiClient } from '../../core/apiClient';
import type {
  DocumentSequence,
  DocumentSequencePayload,
  EntitySetting,
  EntitySettingPayload,
  ODataResponse,
} from '../../core/types';
import { DocumentSequenceDrawer } from './DocumentSequenceDrawer';
import { EntitySettingDrawer } from './EntitySettingDrawer';
import { buildSequencePreview } from './sequencePreview';

type SettingsTab = 'entity-settings' | 'document-sequences';

async function querySettingsAndSequences() {
  const [settingsRes, seqRes] = await Promise.all([
    apiClient.get<ODataResponse<EntitySetting>>(
      '/api/odata/EntitySetting?$expand=DocumentSequence&$count=true'
    ),
    apiClient.get<ODataResponse<DocumentSequence>>(
      '/api/odata/DocumentSequence?$count=true'
    ),
  ]);

  const settingsList = settingsRes.data.value ?? [];
  const seqList = seqRes.data.value ?? [];
  return {
    settingsList,
    settingsCount: settingsRes.data['@odata.count'] ?? settingsList.length,
    seqList,
    seqCount: seqRes.data['@odata.count'] ?? seqList.length,
  };
}

export function SettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('entity-settings');
  const [searchQuery, setSearchQuery] = useState('');

  const [entitySettings, setEntitySettings] = useState<EntitySetting[]>([]);
  const [entityTotalCount, setEntityTotalCount] = useState<number>(0);
  const [sequences, setSequences] = useState<DocumentSequence[]>([]);
  const [sequenceTotalCount, setSequenceTotalCount] = useState<number>(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [entityDrawerOpen, setEntityDrawerOpen] = useState(false);
  const [editingEntity, setEditingEntity] = useState<EntitySetting | null>(null);

  const [sequenceDrawerOpen, setSequenceDrawerOpen] = useState(false);
  const [editingSequence, setEditingSequence] =
    useState<DocumentSequence | null>(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await querySettingsAndSequences();
      setEntitySettings(data.settingsList);
      setEntityTotalCount(data.settingsCount);
      setSequences(data.seqList);
      setSequenceTotalCount(data.seqCount);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'OData ayar verileri yüklenemedi.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    querySettingsAndSequences()
      .then((data) => {
        if (active) {
          setEntitySettings(data.settingsList);
          setEntityTotalCount(data.settingsCount);
          setSequences(data.seqList);
          setSequenceTotalCount(data.seqCount);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'OData ayar verileri yüklenemedi.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredEntitySettings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return entitySettings;
    return entitySettings.filter(
      (item) =>
        item.TargetTypeFullName?.toLowerCase().includes(q) ||
        item.DocumentSequence?.SequenceName?.toLowerCase().includes(q)
    );
  }, [entitySettings, searchQuery]);

  const filteredSequences = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sequences;
    return sequences.filter(
      (seq) =>
        seq.SequenceName?.toLowerCase().includes(q) ||
        seq.TargetTypeFullName?.toLowerCase().includes(q) ||
        seq.PrefixTemplate?.toLowerCase().includes(q)
    );
  }, [sequences, searchQuery]);

  const handleSaveEntitySetting = async (
    payload: EntitySettingPayload,
    existingOid?: string
  ) => {
    if (existingOid) {
      await apiClient.patch(
        `/api/odata/EntitySetting(${existingOid})?$expand=DocumentSequence`,
        payload
      );
    } else {
      await apiClient.post(
        '/api/odata/EntitySetting?$expand=DocumentSequence',
        payload
      );
    }
    await fetchAll();
  };

  const handleDeleteEntitySetting = async (item: EntitySetting) => {
    await apiClient.delete(`/api/odata/EntitySetting(${item.Oid})`);
    await fetchAll();
  };

  const handleSaveSequence = async (
    payload: DocumentSequencePayload,
    existingOid?: string
  ) => {
    if (existingOid) {
      await apiClient.patch(`/api/odata/DocumentSequence(${existingOid})`, payload);
    } else {
      await apiClient.post('/api/odata/DocumentSequence', payload);
    }
    await fetchAll();
  };

  const handleDeleteSequence = async (seq: DocumentSequence) => {
    await apiClient.delete(`/api/odata/DocumentSequence(${seq.Oid})`);
    await fetchAll();
  };

  const openCreateModal = () => {
    if (activeTab === 'entity-settings') {
      setEditingEntity(null);
      setEntityDrawerOpen(true);
    } else {
      setEditingSequence(null);
      setSequenceDrawerOpen(true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Sistem Ayarları
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Nesne davranışları ve otomatik doküman numaratör şablonları
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void fetchAll()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-700 whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Yenile</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-sm font-medium text-white whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>
              {activeTab === 'entity-settings'
                ? 'Yeni Nesne Ayarı'
                : 'Yeni Numaratör'}
            </span>
          </button>
        </div>
      </div>

      {/* Tabs + Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setActiveTab('entity-settings')}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'entity-settings'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Nesne Ayarları ({entityTotalCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('document-sequences')}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'document-sequences'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Numaratörler ({sequenceTotalCount})
          </button>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tablo veya şablon ara..."
            className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Tab 1: EntitySetting Table */}
      {activeTab === 'entity-settings' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Hedef Tablo (TargetTypeFullName)</th>
                  <th className="py-3 px-4">Otomatik Numaratör</th>
                  <th className="py-3 px-4">Bağlı Şablon</th>
                  <th className="py-3 px-4">Google Drive</th>
                  <th className="py-3 px-4">İş Takibi</th>
                  <th className="py-3 px-4 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  Array.from({ length: 3 }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td className="py-3.5 px-4">
                        <div className="h-4 bg-slate-100 rounded w-48" />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="h-4 bg-slate-100 rounded w-16" />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="h-4 bg-slate-100 rounded w-32" />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="h-4 bg-slate-100 rounded w-14" />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="h-4 bg-slate-100 rounded w-14" />
                      </td>
                      <td className="py-3.5 px-4" />
                    </tr>
                  ))
                ) : filteredEntitySettings.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 px-4 text-center text-sm text-slate-500"
                    >
                      <div>Kayıtlı nesne ayarı bulunamadı.</div>
                      <button
                        type="button"
                        onClick={openCreateModal}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>İlk Nesne Ayarını Ekle</span>
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredEntitySettings.map((item) => (
                    <tr
                      key={item.Oid}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs font-medium text-slate-900">
                        {item.TargetTypeFullName}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {item.EnableAutoNumbering ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                            <Check className="w-3.5 h-3.5" />
                            Aktif
                          </span>
                        ) : (
                          <span className="text-slate-400">Pasif</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {item.DocumentSequence?.SequenceName ?? '—'}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {item.EnableGoogleDrive ? (
                          <span className="text-emerald-700 font-medium">Açık</span>
                        ) : (
                          <span className="text-slate-400">Kapalı</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {item.EnableTaskTracking ? (
                          <span className="text-emerald-700 font-medium">Açık</span>
                        ) : (
                          <span className="text-slate-400">Kapalı</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEntity(item);
                              setEntityDrawerOpen(true);
                            }}
                            className="p-1.5 rounded-md text-slate-500 hover:text-blue-600 hover:bg-blue-50"
                            title="Düzenle"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteEntitySetting(item)}
                            className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50"
                            title="Sil"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: DocumentSequence Table */}
      {activeTab === 'document-sequences' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Şablon Adı</th>
                  <th className="py-3 px-4">Hedef Tablo</th>
                  <th className="py-3 px-4">Canlı Önizleme</th>
                  <th className="py-3 px-4 text-right">Sayaç</th>
                  <th className="py-3 px-4">Yıl</th>
                  <th className="py-3 px-4 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  Array.from({ length: 3 }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td className="py-3.5 px-4">
                        <div className="h-4 bg-slate-100 rounded w-36" />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="h-4 bg-slate-100 rounded w-40" />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="h-4 bg-slate-100 rounded w-32" />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="h-4 bg-slate-100 rounded w-12 ml-auto" />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="h-4 bg-slate-100 rounded w-12" />
                      </td>
                      <td className="py-3.5 px-4" />
                    </tr>
                  ))
                ) : filteredSequences.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 px-4 text-center text-sm text-slate-500"
                    >
                      <div>Kayıtlı numaratör şablonu bulunamadı.</div>
                      <button
                        type="button"
                        onClick={openCreateModal}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>İlk Numaratör Şablonunu Ekle</span>
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredSequences.map((seq) => {
                    const preview = buildSequencePreview({
                      prefixTemplate: seq.PrefixTemplate,
                      includeYear: seq.IncludeYear,
                      currentNumber: seq.CurrentNumber,
                      suffixTemplate: seq.SuffixTemplate,
                      wrapSuffixInParentheses: seq.WrapSuffixInParentheses,
                      securityHashLength: seq.SecurityHashLength,
                    });
                    return (
                      <tr
                        key={seq.Oid}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-3 px-4 font-medium text-slate-900">
                          {seq.SequenceName}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-600">
                          {seq.TargetTypeFullName}
                          <span className="text-slate-400"> · {seq.TargetProperty}</span>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs font-medium text-blue-700 tabular-nums">
                          {preview}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-700">
                          {seq.CurrentNumber}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {seq.IncludeYear ? 'Dahil' : 'Hariç'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSequence(seq);
                                setSequenceDrawerOpen(true);
                              }}
                              className="p-1.5 rounded-md text-slate-500 hover:text-blue-600 hover:bg-blue-50"
                              title="Düzenle"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteSequence(seq)}
                              className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50"
                              title="Sil"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {entityDrawerOpen && (
        <EntitySettingDrawer
          key={editingEntity?.Oid ?? 'new-entity'}
          initialItem={editingEntity}
          sequences={sequences}
          onClose={() => setEntityDrawerOpen(false)}
          onSave={handleSaveEntitySetting}
        />
      )}

      {sequenceDrawerOpen && (
        <DocumentSequenceDrawer
          key={editingSequence?.Oid ?? 'new-sequence'}
          initialItem={editingSequence}
          onClose={() => setSequenceDrawerOpen(false)}
          onSave={handleSaveSequence}
        />
      )}
    </div>
  );
}
