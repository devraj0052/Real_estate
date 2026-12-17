import { NestivaLogo } from './NestivaLogo';

interface FooterProps {
  onNavigate: (path: string) => void;
  onOpenPortal: () => void;
}

export function Footer({ onNavigate, onOpenPortal }: FooterProps) {
  return (
    <footer className="bg-[#14281D] text-white border-t border-white/10">
      <div className="max-w-[1360px] mx-auto px-6 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5 space-y-4">
          <NestivaLogo tone="light" />
          <p className="text-sm text-white/75 max-w-sm leading-relaxed">
            NESTIVA is an independent online real estate buy and sell marketplace headquartered in
            Gujarat, connecting buyers, sellers, and verified advisors across India.
          </p>
          <p className="text-xs text-white/60">
            Gujarat · Maharashtra · Karnataka · Delhi NCR · Rajasthan · Telangana
          </p>
        </div>

        <div className="md:col-span-3 space-y-2.5 text-sm">
          <p className="text-xs uppercase tracking-wider text-[#B5CE4B] font-semibold mb-3">
            Marketplace
          </p>
          <a
            href="/buy"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/buy');
            }}
            className="block text-white/80 hover:text-white cursor-pointer"
          >
            Buy Properties
          </a>
          <a
            href="/search"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/search');
            }}
            className="block text-white/80 hover:text-white cursor-pointer"
          >
            Advanced Search
          </a>
          <a
            href="/list-property"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/list-property');
            }}
            className="block text-white/80 hover:text-white cursor-pointer"
          >
            List a Property
          </a>
          <a
            href="/advisors"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/advisors');
            }}
            className="block text-white/80 hover:text-white cursor-pointer"
          >
            Verified Advisors
          </a>
          <button
            type="button"
            onClick={onOpenPortal}
            className="block text-white/80 hover:text-white cursor-pointer"
          >
            Client &amp; Admin Portal
          </button>
        </div>

        <div className="md:col-span-4 space-y-2.5 text-sm">
          <p className="text-xs uppercase tracking-wider text-[#B5CE4B] font-semibold mb-3">
            NESTIVA Headquarters &amp; Desk
          </p>
          <p className="text-white/80">Sindhu Bhavan Road, Bodakdev, Ahmedabad, Gujarat 380054</p>
          <p className="text-white/80">Vesu Riverfront Corridor, Surat, Gujarat 395007</p>
          <p className="text-white/65 text-xs pt-2">
            Every listed property displays its seller-declared RERA / NA registration ID across
            Residential, Commercial &amp; Industrial segments.
          </p>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-[1360px] mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/60">
          <span>© {new Date().getFullYear()} NESTIVA. Independent Real Estate Marketplace.</span>
          <span>Gujarat &amp; All India · Buy · Sell · Verified Advisory</span>
        </div>
      </div>
    </footer>
  );
}
