import { Link } from 'react-router-dom';
import { landingSections } from '../../routes/publicNavigation';

export function Footer() {
  return (
    <footer className="border-t border-[#E5E7EB] bg-white">
      <div className="mx-auto flex max-w-[100rem] flex-wrap items-center justify-between gap-x-8 gap-y-2 px-[clamp(1.25rem,5vw,5rem)] py-5">
        <Link to="/" aria-label="FoodRescue Beranda" className="inline-flex min-h-11 items-center font-heading text-lg font-extrabold text-[#0F172A]">
          <span className="text-[#15803D]">Food</span>Rescue
        </Link>
        <nav aria-label="Platform" className="flex flex-wrap gap-x-5">
          {landingSections.map(({ hash, label }) => (
            <Link key={hash} to={{ pathname: '/', hash }} className="inline-flex min-h-11 items-center text-sm text-[#334155] hover:text-[#15803D] hover:underline">
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}

export default Footer;
