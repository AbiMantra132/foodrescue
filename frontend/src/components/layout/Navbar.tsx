import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getPortalPathForRole, getSession } from '../../services/auth';
import { landingSections } from '../../routes/publicNavigation';

const navigation = [
  { hash: '', label: 'Beranda' },
  ...landingSections,
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const { hash, pathname } = useLocation();
  const session = getSession();
  const closeMenu = () => setOpen(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const links = navigation.map((item) => (
    <Link
      key={item.hash}
      to={{ pathname: '/', hash: item.hash }}
      aria-current={pathname === '/' && hash === item.hash ? (item.hash ? 'location' : 'page') : undefined}
      onClick={closeMenu}
      className="nav-link-underline inline-flex min-h-11 items-center text-sm font-semibold text-[#334155] transition-colors hover:text-[#15803D] aria-[current]:text-[#15803D]"
    >
      {item.label}
    </Link>
  ));

  const accountLinks = session ? (
    <Link
      to={getPortalPathForRole(session.role)}
      onClick={closeMenu}
      className="motion-action inline-flex min-h-11 items-center justify-center rounded-full bg-[#15803D] px-5 text-sm font-bold text-white hover:bg-[#166534]"
    >
      Buka portal
    </Link>
  ) : (
    <>
      <Link
        to="/login"
        onClick={closeMenu}
        className="inline-flex min-h-11 items-center justify-center text-sm font-semibold transition-colors hover:text-[#15803D]"
      >
        Masuk
      </Link>
      <Link
        to="/register/penyedia"
        onClick={closeMenu}
        className="motion-action inline-flex min-h-11 items-center justify-center rounded-full bg-[#15803D] px-5 text-sm font-bold text-white hover:bg-[#166534]"
      >
        Daftar
      </Link>
    </>
  );

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-200 ${
        scrolled
          ? 'border-b border-[#e6e4dd]/80 bg-white/95 shadow-xs backdrop-blur-md'
          : 'border-b border-transparent bg-white'
      }`}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          closeMenu();
          menuButton.current?.focus();
        }
      }}
    >
      <div className="mx-auto flex min-h-16 max-w-[100rem] items-center justify-between gap-4 px-[clamp(1.25rem,5vw,5rem)]">
        <Link to="/" onClick={closeMenu} aria-label="FoodRescue Beranda" className="inline-flex min-h-11 items-center font-heading text-lg font-extrabold tracking-tight text-[#0F172A]">
          <span className="text-[#15803D]">Food</span>Rescue
        </Link>
        <nav aria-label="Navigasi utama" className="hidden items-center gap-4 md:flex lg:gap-8">{links}</nav>
        <div className="hidden items-center gap-4 md:flex">{accountLinks}</div>
        <button
          ref={menuButton}
          type="button"
          aria-expanded={open}
          aria-controls="mobile-navigation"
          onClick={() => setOpen(!open)}
          className="min-h-11 rounded-lg px-3 text-sm font-semibold text-[#15803D] hover:underline md:hidden"
        >
          {open ? 'Tutup menu' : 'Menu'}
        </button>
      </div>
      <nav id="mobile-navigation" aria-label="Navigasi seluler" hidden={!open} className="px-[clamp(1.25rem,5vw,5rem)] pb-5 md:hidden">
        <div className="grid">{links}</div>
        <div className="mt-3 flex flex-wrap items-center gap-5">{accountLinks}</div>
      </nav>
    </header>
  );
}

export default Navbar;
