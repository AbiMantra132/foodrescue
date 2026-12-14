import { useEffect, useState } from 'react';
import { Outlet, NavLink, useLocation, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  HandHeart,
  Settings,
  Headphones,
  MessageCircle,
  Menu,
  X,
  CheckCircle2,
  Phone,
  LogOut,
  Building2,
  ChevronRight,
  MapPin,
} from 'lucide-react';
import { PengelolaProvider, usePengelola } from './PengelolaContext';
import { clearSession } from '../../services/auth';
import { FoodRescueWordmark } from '../../components/ui/FoodRescueWordmark';
import { ChatbotModal } from '../../components/chat/ChatbotModal';
import { ModalShell } from '../../components/ui/ModalShell';

function LayoutInner() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const {
    accountData,
    refreshData,
    toastMessage,
    isChatModalOpen,
    setIsChatModalOpen,
    isHotlineModalOpen,
    setIsHotlineModalOpen,
  } = usePengelola();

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

  const isSurplusActive =
    location.pathname.startsWith('/pengelola/klaim') ||
    location.pathname.startsWith('/pengelola/surplus');

  const initials = accountData.institutionName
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
            <div className="text-[11px] font-semibold text-[#475569]">Portal Pengelola</div>
          </div>
        </Link>
      </div>

      <div className="mx-3 mb-4 rounded-xl border border-[#e6e4dd] bg-white p-3">
        <div className="flex items-center gap-2.5">
          <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#ecfdf3] text-[#15803d]">
            <Building2 className="size-4.5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold text-[#0f172a]">
              {accountData.institutionName}
            </div>
            <div className="truncate text-xs font-medium text-[#166534]">Mitra Terverifikasi</div>
          </div>
        </div>
      </div>

      <nav aria-label="Menu pengelola" className="flex-1 space-y-1 px-3">
        <NavLink
          to="/pengelola/ringkasan"
          onClick={() => setSidebarOpen(false)}
          className={({ isActive }) =>
            `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
              isActive && !isSurplusActive
                ? 'bg-[#15803d] font-semibold text-white'
                : 'text-[#475569] hover:bg-white hover:text-[#0f172a]'
            }`
          }
        >
          <LayoutDashboard className="size-4.5 shrink-0" aria-hidden="true" />
          <span>Dashboard</span>
        </NavLink>

        <NavLink
          to="/pengelola/klaim"
          onClick={() => setSidebarOpen(false)}
          className={() =>
            `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
              isSurplusActive
                ? 'bg-[#15803d] font-semibold text-white'
                : 'text-[#475569] hover:bg-white hover:text-[#0f172a]'
            }`
          }
        >
          <HandHeart className="size-4.5 shrink-0" aria-hidden="true" />
          <span>Klaim Surplus</span>
        </NavLink>

        <NavLink
          to="/pengelola/pengaturan"
          onClick={() => setSidebarOpen(false)}
          className={({ isActive }) =>
            `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-[#15803d] font-semibold text-white'
                : 'text-[#475569] hover:bg-white hover:text-[#0f172a]'
            }`
          }
        >
          <Settings className="size-4.5 shrink-0" aria-hidden="true" />
          <span>Pengaturan Akun</span>
        </NavLink>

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
          <div className="flex items-center gap-2">
            <Headphones className="size-4 text-[#15803d]" aria-hidden="true" />
            <p className="text-xs font-bold text-[#0f172a]">Bantuan</p>
          </div>
          <p className="mt-1 mb-3 text-xs leading-relaxed text-[#475569]">
            Cari panduan untuk memilih donasi atau mengajukan klaim.
          </p>
          <button
            type="button"
            onClick={() => setIsChatModalOpen(true)}
            className="rescue-action rescue-action-primary motion-action w-full justify-between text-xs"
          >
            <span className="flex items-center gap-1.5">
              <MessageCircle className="size-4" aria-hidden="true" />
              <span>Buka Asisten</span>
            </span>
            <ChevronRight className="size-4" aria-hidden="true" />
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
          aria-label="Navigasi pengelola"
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

            <div className="flex min-w-0 items-center gap-2">
              <MapPin className="hidden size-4 shrink-0 text-[#15803d] sm:block" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#0f172a]">
                  {accountData.institutionName}
                </p>
                <p className="hidden truncate text-xs text-[#475569] sm:block">
                  {accountData.address || 'Alamat posko belum dilengkapi'}
                </p>
              </div>
              <span className="ml-2 hidden items-center gap-1.5 rounded-md bg-[#ecfdf3] px-2.5 py-1 text-[11px] font-semibold text-[#166534] md:inline-flex">
                <span className="motion-live-dot size-1.5 rounded-full bg-[#15803d]" aria-hidden="true" />
                <span>Siap Menerima Surplus</span>
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setIsChatModalOpen(true)}
              className="motion-action inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#e6e4dd] bg-[#fcfbf8] px-3 text-xs font-semibold text-[#0f172a] hover:bg-[#f5f4ed]"
            >
              <MessageCircle className="size-4 text-[#15803d]" aria-hidden="true" />
              <span className="hidden sm:inline">Asisten</span>
            </button>

            <div className="hidden text-right sm:block">
              <p className="text-xs font-bold text-[#0f172a]">{accountData.picName}</p>
              <p className="text-[11px] font-medium text-[#475569]">Koordinator Penyaluran</p>
            </div>

            <div className="grid size-9 place-items-center rounded-full bg-[#15803d] text-xs font-bold text-white">
              {initials || 'PG'}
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
        isOpen={isChatModalOpen}
        onClose={() => setIsChatModalOpen(false)}
        role="pengelola"
        userName={accountData.picName || accountData.institutionName}
        onActionTriggered={(tool) => {
          if (tool === 'claim_food_batch') {
            refreshData();
          }
        }}
      />

      <ModalShell
        open={isHotlineModalOpen}
        onClose={() => setIsHotlineModalOpen(false)}
        titleId="pengelola-hotline-title"
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-4 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-full bg-[#ecfdf3] text-[#15803d]">
            <Phone className="size-5" aria-hidden="true" />
          </div>
          <div>
            <h3 id="pengelola-hotline-title" className="font-heading text-base font-bold text-[#0f172a]">
              Koordinasi Logistik Darurat
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#475569]">
              Hubungi nomor koordinator penyaluran atau gunakan Asisten FoodRescue jika terjadi kendala pengambilan di lokasi mitra.
            </p>
          </div>
          <div className="rounded-xl border border-[#e6e4dd] bg-[#fcfbf8] p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">
              Kontak Posko Terdaftar
            </div>
            <div className="mt-1 font-mono text-base font-bold text-[#0f172a]">
              {accountData.phone || 'Belum ada nomor kontak'}
            </div>
          </div>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => setIsHotlineModalOpen(false)}
              className="rescue-action rescue-action-secondary flex-1 text-xs"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={() => {
                setIsHotlineModalOpen(false);
                setIsChatModalOpen(true);
              }}
              className="rescue-action rescue-action-primary motion-action flex-1 text-xs"
            >
              Buka Asisten
            </button>
          </div>
        </div>
      </ModalShell>
    </div>
  );
}

export function PengelolaLayout() {
  return (
    <PengelolaProvider>
      <LayoutInner />
    </PengelolaProvider>
  );
}

export default PengelolaLayout;
