import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { apiClient } from '../../core/apiClient';
import type { ApplicationUser, ODataResponse } from '../../core/types';

type ActiveFilter = 'all' | 'active' | 'inactive';

async function queryUsers() {
  const response = await apiClient.get<ODataResponse<ApplicationUser>>(
    '/api/odata/ApplicationUser?$count=true'
  );
  const list = response.data.value ?? [];
  return {
    list,
    count: response.data['@odata.count'] ?? list.length,
  };
}

export function UsersPage() {
  const [users, setUsers] = useState<ApplicationUser[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ActiveFilter>('all');

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { list, count } = await queryUsers();
      setUsers(list);
      setTotalCount(count);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Kullanıcı listesi OData servisinden alınamadı.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    queryUsers()
      .then(({ list, count }) => {
        if (active) {
          setUsers(list);
          setTotalCount(count);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Kullanıcı listesi OData servisinden alınamadı.'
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

  const handleToggleActive = async (user: ApplicationUser) => {
    try {
      await apiClient.patch(`/api/odata/ApplicationUser(${user.Oid})`, {
        IsActive: !user.IsActive,
      });
      await fetchUsers();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Kullanıcı durumu güncellenemedi.'
      );
    }
  };

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter === 'active' && !u.IsActive) return false;
      if (statusFilter === 'inactive' && u.IsActive) return false;
      if (!q) return true;
      return (
        u.UserName?.toLowerCase().includes(q) ||
        (u.GoogleEmail ?? '').toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Kullanıcılar
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Toplam <span className="font-medium tabular-nums">{totalCount}</span>{' '}
            kayıtlı ApplicationUser
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchUsers()}
          disabled={loading}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-700 whitespace-nowrap"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Yenile</span>
        </button>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          {(
            [
              { id: 'all', label: 'Tümü' },
              { id: 'active', label: 'Aktif' },
              { id: 'inactive', label: 'Pasif' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Kullanıcı adı veya Google e-posta ara..."
            className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Kullanıcı Adı (UserName)</th>
                <th className="py-3 px-4">Google E-posta (GoogleEmail)</th>
                <th className="py-3 px-4">Oid</th>
                <th className="py-3 px-4">Durum (IsActive)</th>
                <th className="py-3 px-4 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="py-3.5 px-4">
                      <div className="h-4 bg-slate-100 rounded w-40" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-4 bg-slate-100 rounded w-48" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-4 bg-slate-100 rounded w-32" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-4 bg-slate-100 rounded w-16" />
                    </td>
                    <td className="py-3.5 px-4" />
                  </tr>
                ))
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 px-4 text-center text-sm text-slate-500"
                  >
                    Arama kriterlerine uyan kullanıcı bulunamadı.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr
                    key={user.Oid}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {user.UserName}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {user.GoogleEmail || '—'}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-400 tabular-nums">
                      {user.Oid}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium">
                      {user.IsActive ? (
                        <span className="text-emerald-700">Aktif</span>
                      ) : (
                        <span className="text-red-700">Pasif</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => void handleToggleActive(user)}
                        className="rounded-md border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap"
                      >
                        {user.IsActive ? 'Pasife Al' : 'Aktifleştir'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
