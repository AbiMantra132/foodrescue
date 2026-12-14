import { useEffect, useState } from 'react';
import { Outlet, NavLink, useLocation, useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  History,
  Settings,
  Menu,
  X,
  Search,
  CheckCircle2,
  LogOut,
  MessageCircle,
  ChevronRight,
} from 'lucide-react';
import { AdminProvider, useAdmin } from './AdminContext';
import { clearSession } from '../../services/auth';
import { FoodRescueWordmark } from '../../components/ui/FoodRescueWordmark';
import { ChatbotModal } from '../../components/chat/ChatbotModal';

function LayoutInner() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const {
    queueList,
    profile,
    toastMessage,
    searchFilter,
    setSearchFilter,
    refreshQueue,
  } = useAdmin();

  useEffect(() => {
    if (!sidebarOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setSidebarOpen(false);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen]);

  const isVerifikasiPage = location.pathname.includes('/admin/verifikasi');
  const antreanCount = queueList.length;
  const kritisCount = queueList.filter((q) => q.isUrgent).length;

  const handleLogout = () => {
    clearSession();
    navigate('/login');
  };

  const navItems = [
    {
      to: '/admin/verifikasi',
      icon: ShieldCheck,
      label: 'Verifikasi Surplus',
      showBadge: !isVerifikasiPage && antreanCount > 0,
      badgeVal: antreanCount,
    },
    {
      to: '/admin/riwayat',
      icon: History,
      label: 'Riwayat Kurasi',
      showBadge: false,
      badgeVal: 0,
    },
    {
      to: '/admin/pengaturan',
      icon: Settings,
      label: 'Pengaturan',
      showBadge: false,
      badgeVal: 0,
    },
  ];

  const initials = profile.name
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
            <div className="text-[11px] font-semibold text-[#475569]">Admin Verifikator</div>
          </div>
        </Link>
      </div>

      <div className="mx-3 mb-4 rounded-xl border border-[#e6e4dd] bg-white p-3">
        <div className="text-xs font-bold text-[#0f172a] truncate">{profile.name}</div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-[#166534]">
          <span className="motion-live-dot size-2 rounded-full bg-[#15803d]" aria-hidden="true" />
          <span>{profile.nodeStatus}</span>
        </div>
      </div>

      <nav aria-label="Menu admin" className="flex-1 space-y-1 px-3">
        {navItems.map(({ to, icon: Icon, label, showBadge, badgeVal }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex min-h-11 items-center justify-between rounded-xl px-3 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#15803d] font-semibold text-white'
                  : 'text-[#475569] hover:bg-white hover:text-[#0f172a]'
              }`
            }
          >
            <div className="flex items-center gap-3">
              <Icon className="size-4.5 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </div>
            {showBadge && (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#b45309] px-1.5 py-0.5 text-[11px] font-bold text-white">
                {badgeVal}
              </span>
            )}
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

      <div className="m-3 space-y-3">
        <div className="rounded-xl border border-[#e6e4dd] bg-white p-3 text-xs text-[#475569]">
          <div className="font-semibold text-[#0f172a]">Antrean Aktif</div>
          <p className="mt-0.5 text-[11px]">
            {antreanCount} batch menunggu kurasi ({kritisCount} prioritas)
          </p>
        </div>
        <div className="rounded-xl border border-[#e6e4dd] bg-white p-3.5">
          <p className="text-xs font-bold text-[#0f172a]">Asisten Kurasi</p>
          <p className="mt-1 mb-3 text-xs leading-relaxed text-[#475569]">
            Cek antrean prioritas dan panduan SOP verifikasi langsung lewat asisten.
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
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigasi admin"
        >
          <div className="absolute inset-0 bg-slate-950/45" onClick={() => setSidebarOpen(false)} />
          <aside className="motion-enter relative h-full w-64 overflow-y-auto border-r border-[#e6e4dd] shadow-xl">
            <div className="flex justify-end bg-[#f5f4ed] px-3 pt-3 lg:hidden">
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
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#e6e4dd] px-3 text-xs font-semibold text-[#0f172a] hover:bg-[#f5f4ed] lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu navigasi"
            >
              <Menu className="size-4.5" aria-hidden="true" />
              <span>Menu</span>
            </button>

            {isVerifikasiPage ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#f5f4ed] px-2.5 py-1 text-xs font-semibold text-[#0f172a]">
                  <span className="size-1.5 rounded-full bg-[#15803d]" aria-hidden="true" />
                  <span>{antreanCount} Menunggu</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                  <span className="size-1.5 rounded-full bg-amber-600" aria-hidden="true" />
                  <span>{kritisCount} Prioritas</span>
                </span>
              </div>
            ) : (
              <div className="relative max-w-md flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#64748b]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Cari batch ID, makanan, atau mitra..."
                  className="portal-input pl-10 pr-4 text-xs"
                />
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setIsChatOpen(true)}
              className="motion-action inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#e6e4dd] bg-[#fcfbf8] px-3 text-xs font-semibold text-[#0f172a] hover:bg-[#f5f4ed]"
            >
              <MessageCircle className="size-4 text-[#15803d]" aria-hidden="true" />
              <span className="hidden sm:inline">Asisten</span>
            </button>

            <div className="hidden text-right sm:block">
              <p className="text-xs font-bold text-[#0f172a]">{profile.name}</p>
              <p className="text-[11px] font-medium text-[#475569]">{profile.nip}</p>
            </div>

            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.name}
                className="size-9 rounded-full border border-[#e6e4dd] object-cover"
              />
            ) : (
              <div className="grid size-9 place-items-center rounded-full bg-[#15803d] text-xs font-bold text-white">
                {initials || 'AD'}
              </div>
            )}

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

        <main className="flex-1 overflow-auto p-4 sm:p-6">
          <Outlet />
        </main>
      </div>

      {toastMessage && (
        <div
          role="status"
          className="motion-enter fixed top-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-[#166534] bg-[#15803d] px-4 py-2.5 text-xs font-semibold text-white shadow-lg sm:text-sm"
        >
          <CheckCircle2 className="size-4.5 shrink-0" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}

      <ChatbotModal
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        role="admin"
        userName={profile.name}
        onActionTriggered={() => {
          refreshQueue();
        }}
      />
    </div>
  );
}

export function AdminLayout() {
  return (
    <AdminProvider>
      <LayoutInner />
    </AdminProvider>
  );
}

export default AdminLayout;
