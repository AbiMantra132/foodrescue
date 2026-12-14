import { useEffect, useState } from 'react';
import { Outlet, NavLink, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  Settings,
  Building2,
  Menu,
  X,
  LogOut,
  MessageCircle,
  ChevronRight,
} from 'lucide-react';
import { ProviderProvider, useProvider } from './ProviderContext';
import { clearSession } from '../../services/auth';
import { FoodRescueWordmark } from '../../components/ui/FoodRescueWordmark';
import { ChatbotModal } from '../../components/chat/ChatbotModal';

function LayoutInner() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const { accountData, isChatOpen, setIsChatOpen } = useProvider();

  useEffect(() => {
    if (!sidebarOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setSidebarOpen(false);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen]);

  const handleLogout = () => {
    clearSession();
    navigate('/login');
  };

  const navItems = [
    { to: '/provider/ringkasan', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/provider/surplus', icon: Package, label: 'Surplus Saya', end: true },
    { to: '/provider/surplus/baru', icon: PlusCircle, label: 'Tambah donasi' },
    { to: '/provider/pengaturan', icon: Settings, label: 'Pengaturan Akun' },
  ];

  const initials = accountData.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#f5f4ed]">
      <div className="px-5 pt-5 pb-4">
        <Link to="/" className="inline-flex min-h-11 items-center gap-2.5">
          <div>
            <div className="font-heading text-base font-extrabold leading-tight text-[#0f172a]">
              <FoodRescueWordmark />
            </div>
            <div className="text-[11px] font-semibold text-[#475569]">Portal Penyedia</div>
          </div>
        </Link>
      </div>

      <div className="mx-3 mb-4 rounded-xl border border-[#e6e4dd] bg-white p-3">
        <div className="flex items-center gap-2.5">
          <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#ecfdf3] text-[#15803d]">
            <Building2 className="size-4.5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold text-[#0f172a]">{accountData.name}</div>
            <div className="truncate text-xs text-[#475569]">Mitra Penyedia</div>
          </div>
        </div>
      </div>

      <nav aria-label="Menu penyedia" className="flex-1 space-y-1 px-3">
        {navItems.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#15803d] font-semibold text-white'
                  : 'text-[#475569] hover:bg-white hover:text-[#0f172a]'
              }`
            }
          >
            <Icon className="size-4.5 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}

        <button
          type="button"
          onClick={handleLogout}
          className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-[#475569] transition-colors hover:bg-rose-50 hover:text-rose-700"
        >
          <LogOut className="size-4.5 shrink-0" aria-hidden="true" />
          <span>Keluar</span>
        </button>
      </nav>

      <div className="mx-3 mt-4 mb-5">
        <div className="rounded-xl border border-[#e6e4dd] bg-white p-3.5">
          <p className="text-xs font-bold text-[#0f172a]">Bantuan</p>
          <p className="mt-1 mb-3 text-xs leading-relaxed text-[#475569]">
            Cari panduan untuk menambah atau mengelola donasi.
          </p>
          <button
            type="button"
            onClick={() => setIsChatOpen(true)}
            className="rescue-action rescue-action-primary motion-action w-full justify-between text-xs"
          >
            <span className="flex items-center gap-1.5">
              <MessageCircle className="size-4" aria-hidden="true" />
              <span>Buka Asisten</span>
            </span>
            <ChevronRight className="motion-arrow size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#fcfbf8] text-[#0f172a] antialiased">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 overflow-y-auto border-r border-[#e6e4dd] lg:block">
        {sidebarContent}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigasi penyedia">
          <div className="absolute inset-0 bg-slate-950/45" onClick={() => setSidebarOpen(false)} />
          <aside className="motion-enter relative h-full w-64 overflow-y-auto border-r border-[#e6e4dd] shadow-xl">
            <div className="flex justify-end px-3 pt-3 lg:hidden">
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="inline-flex size-11 items-center justify-center rounded-lg text-[#475569] hover:bg-white"
                aria-label="Tutup menu"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#e6e4dd] bg-white px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#e6e4dd] px-3 text-xs font-semibold text-[#0f172a] hover:bg-[#f5f4ed] lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu navigasi"
            >
              <Menu className="size-4.5" aria-hidden="true" />
              <span>Menu</span>
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#0f172a]">{accountData.name}</p>
              <p className="hidden truncate text-xs text-[#475569] sm:block">
                {accountData.address || 'Alamat lokasi belum dilengkapi'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-bold text-[#0f172a]">{accountData.name}</p>
              <p className="text-[11px] font-medium text-[#166534]">Penyedia Terdaftar</p>
            </div>
            <div className="grid size-9 place-items-center rounded-full bg-[#15803d] text-xs font-bold text-white">
              {initials || 'FR'}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex size-11 items-center justify-center rounded-lg text-[#475569] transition-colors hover:bg-rose-50 hover:text-rose-700"
              aria-label="Keluar akun"
              title="Keluar akun"
            >
              <LogOut className="size-4.5" aria-hidden="true" />
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>

      <ChatbotModal
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        role="penyedia"
        userName={accountData.name}
      />
    </div>
  );
}

export function ProviderLayout() {
  return (
    <ProviderProvider>
      <LayoutInner />
    </ProviderProvider>
  );
}
