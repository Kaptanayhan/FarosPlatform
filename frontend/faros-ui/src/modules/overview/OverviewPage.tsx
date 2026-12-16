import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Hash,
  RefreshCw,
  Server,
  Settings,
  Users,
} from 'lucide-react';
import { apiClient } from '../../core/apiClient';
import { useAuth } from '../../core/useAuth';
import type {
  ApplicationTenant,
  ApplicationUser,
  DocumentSequence,
  EntitySetting,
  ODataResponse,
} from '../../core/types';

interface OverviewStats {
  entitySettingsCount: number;
  sequencesCount: number;
  usersCount: number;
  tenantsCount: number;
  autoNumberingEnabledCount: number;
}

async function fetchOverviewStats(): Promise<OverviewStats> {
  const [settingsRes, seqRes, usersRes, tenantsRes] = await Promise.all([
    apiClient.get<ODataResponse<EntitySetting>>(
      '/api/odata/EntitySetting?$count=true'
    ),
    apiClient.get<ODataResponse<DocumentSequence>>(
      '/api/odata/DocumentSequence?$count=true'
    ),
    apiClient.get<ODataResponse<ApplicationUser>>(
      '/api/odata/ApplicationUser?$count=true'
    ),
    apiClient.get<ODataResponse<ApplicationTenant>>(
      '/api/odata/ApplicationTenant?$count=true'
    ),
  ]);

  const settingsList = settingsRes.data.value ?? [];
  return {
    entitySettingsCount:
      settingsRes.data['@odata.count'] ?? settingsList.length,
    sequencesCount:
      seqRes.data['@odata.count'] ?? seqRes.data.value?.length ?? 0,
    usersCount:
      usersRes.data['@odata.count'] ?? usersRes.data.value?.length ?? 0,
    tenantsCount:
      tenantsRes.data['@odata.count'] ?? tenantsRes.data.value?.length ?? 0,
    autoNumberingEnabledCount: settingsList.filter(
      (item) => item.EnableAutoNumbering
    ).length,
  };
}

export function OverviewPage() {
  const { tenantName, userName } = useAuth();
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const nextStats = await fetchOverviewStats();
      setStats(nextStats);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Sistem özeti OData servisinden alınamadı.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchOverviewStats()
      .then((nextStats) => {
        if (active) setStats(nextStats);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Sistem özeti OData servisinden alınamadı.'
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

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Platform Genel Bakış
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Aktif oturum: <span className="font-medium text-slate-900">{userName}</span>
            {' · '}
            Tenant: <span className="font-medium text-slate-900">{tenantName}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadStats()}
          disabled={loading}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition-colors whitespace-nowrap"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Verileri Yenile</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* 4-Column Metric Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Nesne Ayarları</span>
            <Settings className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 text-3xl font-semibold text-slate-900 tabular-nums">
            {loading ? '—' : stats?.entitySettingsCount ?? 0}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {loading
              ? 'Yükleniyor...'
              : `${stats?.autoNumberingEnabledCount ?? 0} tabloda otomatik numaratör aktif`}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Numaratör Şablonları</span>
            <Hash className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 text-3xl font-semibold text-slate-900 tabular-nums">
            {loading ? '—' : stats?.sequencesCount ?? 0}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            DynamicSequenceEngine tanımları
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Kayıtlı Kullanıcılar</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 text-3xl font-semibold text-slate-900 tabular-nums">
            {loading ? '—' : stats?.usersCount ?? 0}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            ApplicationUser OData kaydı
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Tenant Organizasyonları</span>
            <Building2 className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 text-3xl font-semibold text-slate-900 tabular-nums">
            {loading ? '—' : stats?.tenantsCount ?? 0}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Multi-tenant izole veritabanı şemaları
          </div>
        </div>
      </div>

      {/* Quick Access Modules */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Link
          to="/settings"
          className="group rounded-xl border border-slate-200 bg-white p-6 hover:border-blue-300 transition-colors flex flex-col justify-between gap-4"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">
                Sistem Ayarları &amp; Numaratör Motoru
              </h3>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              <span className="font-mono text-xs text-slate-700">EntitySetting</span> ve{' '}
              <span className="font-mono text-xs text-slate-700">DocumentSequence</span>{' '}
              kayıtlarını yönetin; otomatik kod önizlemelerini canlı olarak test edin.
            </p>
          </div>
          <div className="text-xs font-medium text-blue-600">
            /api/odata/EntitySetting · /api/odata/DocumentSequence
          </div>
        </Link>

        <Link
          to="/users"
          className="group rounded-xl border border-slate-200 bg-white p-6 hover:border-blue-300 transition-colors flex flex-col justify-between gap-4"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">
                Kullanıcı &amp; Google Workspace Yetkileri
              </h3>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Tenant içindeki aktif kullanıcıları, Google Drive e-posta eşleşmelerini ve
              oturum durumlarını görüntüleyin.
            </p>
          </div>
          <div className="text-xs font-medium text-blue-600">
            /api/odata/ApplicationUser
          </div>
        </Link>
      </div>

      {/* API Connection Summary */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-900">
          <Server className="w-4 h-4 text-slate-500" />
          <span>OData v4 Bağlantı Bilgisi</span>
        </div>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="border-t border-slate-100 pt-3">
            <div className="text-xs text-slate-500">API Base URL</div>
            <div className="mt-1 font-mono text-xs text-slate-800">
              {(import.meta.env.VITE_API_BASE_URL as string | undefined) || 'Same-Origin (/api)'}
            </div>
          </div>
          <div className="border-t border-slate-100 pt-3">
            <div className="text-xs text-slate-500">Kimlik Doğrulama</div>
            <div className="mt-1 font-mono text-xs text-slate-800">
              JWT Bearer (POST /api/Authentication/Authenticate)
            </div>
          </div>
          <div className="border-t border-slate-100 pt-3">
            <div className="text-xs text-slate-500">Aktif Tenant Kapsamı</div>
            <div className="mt-1 font-mono text-xs text-slate-800">{tenantName}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
