import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Building2, Lock, User } from 'lucide-react';
import { useAuth } from './useAuth';

const QUICK_ACCOUNTS = [
  { label: 'Host Admin', userName: 'Admin', tenant: 'Host' },
  { label: 'Company 1 Admin', userName: 'Admin@company1.com', tenant: 'company1.com' },
  { label: 'Company 1 User', userName: 'User@company1.com', tenant: 'company1.com' },
];

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();

  const [userName, setUserName] = useState('Admin@company1.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(userName, password);
      navigate('/', { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Giriş yapılamadı.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 grid lg:grid-cols-12">
      <div className="hidden lg:flex lg:col-span-7 flex-col justify-between p-12 border-r border-slate-800/80 bg-slate-900/40">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white font-semibold tracking-tight">
            F
          </div>
          <span className="text-lg font-semibold tracking-tight text-white">
            FarosPlatform
          </span>
        </div>

        <div className="max-w-xl space-y-6">
          <h1 className="text-4xl font-semibold tracking-tight text-white leading-tight [text-wrap:balance]">
            Multi-tenant enterprise configuration and OData control plane.
          </h1>
          <p className="text-base text-slate-400 leading-relaxed">
            Manage dynamic document sequences, entity behaviors, Google Drive folder
            permissions, and tenant user access from a single unified console.
          </p>

          <div className="grid grid-cols-3 gap-6 pt-6 border-t border-slate-800/80">
            <div>
              <div className="text-xs font-medium text-slate-400">Architecture</div>
              <div className="mt-1 text-sm font-medium text-slate-200">
                Multi-Tenant Isolation
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-400">API Protocol</div>
              <div className="mt-1 text-sm font-medium text-slate-200">
                OData v4 &amp; JWT Bearer
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-400">Numbering Engine</div>
              <div className="mt-1 text-sm font-medium text-slate-200">
                Dynamic Sequences
              </div>
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-500">
          FarosCORE · FarosWeb API Client
        </div>
      </div>

      <div className="lg:col-span-5 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-8">
          <div className="lg:hidden flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-semibold">
              F
            </div>
            <span className="text-base font-semibold text-white">FarosPlatform</span>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              Oturum Aç
            </h2>
            <p className="text-sm text-slate-400">
              Tenant hesabı için{' '}
              <span className="font-mono text-slate-300">Kullanıcı@tenant</span>, Host
              oturumu için <span className="font-mono text-slate-300">Admin</span>{' '}
              formatını kullanın.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-lg border border-red-500/30 bg-red-950/50 px-4 py-3 text-sm text-red-200"
            >
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label
                htmlFor="username"
                className="block text-sm font-medium text-slate-200"
              >
                Kullanıcı Adı
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  required
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="Admin@company1.com veya Admin"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block text-sm font-medium text-slate-200"
              >
                Parola
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Geliştirme ortamında boş bırakılabilir"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 px-4 py-2.5 text-sm font-medium text-white transition-colors whitespace-nowrap"
            >
              <span>{submitting ? 'Doğrulanıyor...' : 'Giriş Yap'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-6 border-t border-slate-800/80 space-y-3">
            <div className="text-xs font-medium text-slate-400">
              Hızlı Test Hesapları (Parolasız)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {QUICK_ACCOUNTS.map((acct) => (
                <button
                  key={acct.userName}
                  type="button"
                  onClick={() => {
                    setUserName(acct.userName);
                    setPassword('');
                    setError(null);
                  }}
                  className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/70 hover:bg-slate-800/80 px-3 py-2 text-left transition-colors"
                >
                  <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-200 truncate">
                      {acct.label}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {acct.tenant}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
