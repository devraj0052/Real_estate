import { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Compass,
  Heart,
  IndianRupee,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { PropertyImage } from './PropertyImage';
import {
  buildNotificationEmail,
  estimateMonthlyEMI,
  estimateStateStampDuty,
  formatArea,
  formatINR,
  inferFieldProfile,
  validateInquiryInput,
} from '../utils/marketplace';
import type { EmailNotificationPreview, PropertyListing, UserProfile } from '../types/nestiva';

interface PropertyDetailPageProps {
  property: PropertyListing | null;
  currentUser: UserProfile | null;
  isSaved: boolean;
  onBack: () => void;
  onToggleSave: (propertyId: string) => void;
  onSubmitInquiry: (payload: {
    property: PropertyListing;
    buyerName: string;
    buyerEmail: string;
    type: 'viewing' | 'offer';
    offerAmountINR?: number;
    preferredDate?: string;
    message: string;
  }) => Promise<void>;
}

export function PropertyDetailPage({
  property,
  currentUser,
  isSaved,
  onBack,
  onToggleSave,
  onSubmitInquiry,
}: PropertyDetailPageProps) {
  const [tab, setTab] = useState<'viewing' | 'offer'>('viewing');
  const [buyerName, setBuyerName] = useState(currentUser?.displayName || '');
  const [buyerEmail, setBuyerEmail] = useState(currentUser?.email || '');
  const [preferredDate, setPreferredDate] = useState('2026-12-23');
  const [offerAmount, setOfferAmount] = useState(
    property ? String(Math.round(property.priceINR * 0.96)) : '',
  );
  const [message, setMessage] = useState('');
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [emailPreview, setEmailPreview] = useState<EmailNotificationPreview | null>(null);

  if (!property) {
    return (
      <div className="max-w-[1360px] mx-auto px-6 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold mb-3">Property Not Found</h1>
        <p className="text-sm text-[#525E57] mb-6">
          This listing may have been archived or moved. Explore verified properties across India.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="px-5 py-2.5 rounded-lg bg-[#14281D] text-white text-sm font-semibold cursor-pointer"
        >
          Back to Properties
        </button>
      </div>
    );
  }

  const profile = inferFieldProfile(property.propertyType);
  const monthlyEmi =
    property.intent === 'buy'
      ? estimateMonthlyEMI(property.priceINR, downPaymentPct, 8.65, 20)
      : 0;
  const duty =
    property.intent === 'buy'
      ? estimateStateStampDuty(property.priceINR, property.state)
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveName = buyerName.trim() || currentUser?.displayName || '';
    const effectiveEmail = buyerEmail.trim() || currentUser?.email || '';
    const parsedOffer = tab === 'offer' ? Number(offerAmount) : undefined;

    const validation = validateInquiryInput({
      buyerName: effectiveName,
      buyerEmail: effectiveEmail,
      type: tab,
      offerAmountINR: parsedOffer,
      preferredDate: tab === 'viewing' ? preferredDate : undefined,
      message,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await onSubmitInquiry({
        property,
        buyerName: effectiveName,
        buyerEmail: effectiveEmail,
        type: tab,
        offerAmountINR: parsedOffer,
        preferredDate: tab === 'viewing' ? preferredDate : undefined,
        message: message.trim(),
      });

      const preview = buildNotificationEmail(
        tab === 'viewing' ? 'viewing_confirmation' : 'offer_received',
        {
          recipientName: effectiveName,
          recipientEmail: effectiveEmail,
          propertyTitle: property.title,
          state: property.state,
          city: property.city,
          amountINR: parsedOffer,
          preferredDate: tab === 'viewing' ? preferredDate : undefined,
          originUrl: typeof window !== 'undefined' ? window.location.origin : undefined,
        },
      );
      setEmailPreview(preview);
      setMessage('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F8F7F4] min-h-screen pb-16">
      {/* Top Breadcrumb Bar */}
      <div className="bg-white border-b border-black/8">
        <div className="max-w-[1360px] mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-black/15 bg-[#F8F7F4] hover:bg-[#EFECE6] text-xs font-semibold cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Listings</span>
            </button>
            <p className="text-xs text-[#525E57] flex items-center gap-1.5 truncate">
              <MapPin className="w-3.5 h-3.5 text-[#14281D] shrink-0" aria-hidden="true" />
              <span>
                {property.locality} · {property.city}, {property.state}
                {property.pincode ? ` ${property.pincode}` : ''} · {property.propertyType}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => onToggleSave(property.id)}
            aria-label={isSaved ? `Remove ${property.title} from saved` : `Save ${property.title}`}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
              isSaved
                ? 'bg-[#14281D] text-white border-[#14281D]'
                : 'bg-white text-[#111814] border-black/15 hover:bg-[#EFECE6]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
            <span>{isSaved ? 'Saved' : 'Save Property'}</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-[1360px] mx-auto px-6 pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#525E57] mb-1">
              {property.propertyType} · {property.intent === 'lease' ? 'For Lease' : 'For Sale'}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#111814] tracking-tight">
              {property.title}
            </h1>
          </div>

          <div className="aspect-[16/10] rounded-xl overflow-hidden bg-[#14281D]">
            <PropertyImage
              imageKey={property.imageKey}
              alt={`${property.title} architectural view`}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Core Metrics Grid */}
          <div className="bg-white border border-black/8 rounded-xl p-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#525E57]">Price</p>
              <p className="font-mono text-base font-semibold text-[#111814] tabular-nums whitespace-nowrap mt-1">
                {formatINR(property.priceINR, property.intent)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#525E57]">
                {profile === 'plot' ? 'Plot Area' : 'Built-Up Area'}
              </p>
              <p className="font-mono text-base font-semibold text-[#111814] tabular-nums whitespace-nowrap mt-1">
                {formatArea(property.areaSqFt)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#525E57]">
                {profile === 'plot'
                  ? 'Zoning'
                  : profile === 'industrial'
                    ? 'Ceiling / Power'
                    : profile === 'commercial'
                      ? 'Configuration'
                      : 'Configuration'}
              </p>
              <p className="text-sm font-semibold text-[#111814] mt-1">
                {profile === 'plot'
                  ? property.specs?.zoning || 'Clear NA Title'
                  : profile === 'industrial'
                    ? `${property.specs?.ceilingHeightFt || 28} ft · ${property.specs?.powerLoadKva || 150} kVA`
                    : profile === 'commercial'
                      ? property.specs?.workstations
                        ? `${property.specs.workstations} Seats · ${property.bathrooms} WC`
                        : `${property.bathrooms} Washrooms`
                      : `${property.bedrooms} BHK · ${property.bathrooms} Bath`}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#525E57]">Orientation</p>
              <p className="text-sm font-semibold text-[#111814] mt-1 flex items-center gap-1 whitespace-nowrap">
                <Compass className="w-3.5 h-3.5 text-[#525E57] shrink-0" aria-hidden="true" />
                <span>{property.facing || 'East Facing'}</span>
              </p>
            </div>
          </div>

          {/* Dynamic Property-Type Specific Specifications */}
          {(property.plotAreaSqFt ||
            property.furnishing ||
            property.floorInfo ||
            property.specs) && (
            <div className="bg-white border border-black/8 rounded-xl p-5">
              <h2 className="font-display text-base font-semibold mb-3">
                {property.propertyType} Specifications
              </h2>
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <dt className="text-[#525E57]">State &amp; City</dt>
                  <dd className="font-semibold mt-0.5">
                    {property.city}, {property.state}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#525E57]">Possession</dt>
                  <dd className="font-semibold mt-0.5">
                    {property.possession || 'Ready to Move'}
                  </dd>
                </div>
                {(property.furnishing || property.specs?.furnishing) && (
                  <div>
                    <dt className="text-[#525E57]">Furnishing</dt>
                    <dd className="font-semibold mt-0.5">
                      {property.furnishing || property.specs?.furnishing}
                    </dd>
                  </div>
                )}
                {(property.floorInfo || property.specs?.floorInfo) && (
                  <div>
                    <dt className="text-[#525E57]">Floor / Elevation</dt>
                    <dd className="font-semibold mt-0.5">
                      {property.floorInfo || property.specs?.floorInfo}
                    </dd>
                  </div>
                )}
                {(property.plotAreaSqFt || property.specs?.plotAreaSqFt) && (
                  <div>
                    <dt className="text-[#525E57]">Plot Area</dt>
                    <dd className="font-mono font-semibold mt-0.5">
                      {formatArea(property.plotAreaSqFt || property.specs?.plotAreaSqFt || 0)}
                    </dd>
                  </div>
                )}
                {property.specs?.roadWidthFt && (
                  <div>
                    <dt className="text-[#525E57]">Approach Road</dt>
                    <dd className="font-mono font-semibold mt-0.5">{property.specs.roadWidthFt} ft</dd>
                  </div>
                )}
                {property.specs?.frontageFt && (
                  <div>
                    <dt className="text-[#525E57]">Frontage</dt>
                    <dd className="font-mono font-semibold mt-0.5">{property.specs.frontageFt} ft</dd>
                  </div>
                )}
                {property.specs?.loadingDocks !== undefined && (
                  <div>
                    <dt className="text-[#525E57]">Loading Docks</dt>
                    <dd className="font-mono font-semibold mt-0.5">{property.specs.loadingDocks}</dd>
                  </div>
                )}
                {property.specs?.parkingSpaces !== undefined && (
                  <div>
                    <dt className="text-[#525E57]">Parking Bays</dt>
                    <dd className="font-mono font-semibold mt-0.5">{property.specs.parkingSpaces}</dd>
                  </div>
                )}
              </dl>
            </div>
          )}

          <div>
            <h2 className="font-display text-lg font-semibold mb-2">Overview &amp; Highlights</h2>
            <p className="text-sm text-[#525E57] leading-relaxed">{property.description}</p>
          </div>

          <div className="bg-white border border-black/8 rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-black/8">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14281D]">
                <ShieldCheck className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
                <span>RERA / Registration ID</span>
              </span>
              <span className="font-mono text-xs text-[#111814]">{property.reraId}</span>
            </div>
            <p className="text-xs text-[#525E57]">{property.highlights.join(' · ')}</p>
          </div>

          {property.intent === 'buy' && duty && (
            <div className="bg-[#EFECE6] rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-base font-semibold text-[#111814]">
                  {property.state} Financing &amp; Stamp Duty Estimate
                </h2>
                <span className="font-mono text-xs text-[#525E57] tabular-nums">
                  8.65% p.a. · 20 yrs
                </span>
              </div>

              <div>
                <label
                  htmlFor="detail-down-payment"
                  className="flex items-center justify-between text-xs font-medium text-[#111814] mb-1.5"
                >
                  <span>Down Payment</span>
                  <span className="font-mono tabular-nums">{downPaymentPct}%</span>
                </label>
                <input
                  id="detail-down-payment"
                  type="range"
                  min={10}
                  max={60}
                  step={5}
                  value={downPaymentPct}
                  onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                  className="w-full accent-[#14281D]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-black/10">
                <div>
                  <p className="text-[11px] text-[#525E57]">Est. Monthly EMI</p>
                  <p className="font-mono text-sm font-semibold text-[#14281D] tabular-nums">
                    {formatINR(monthlyEmi)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#525E57]">Stamp Duty ({duty.ratePct}%)</p>
                  <p className="font-mono text-sm font-medium text-[#111814] tabular-nums">
                    {formatINR(duty.stampDutyINR)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#525E57]">Reg. Fee (1.0%)</p>
                  <p className="font-mono text-sm font-medium text-[#111814] tabular-nums">
                    {formatINR(duty.registrationINR)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Viewing / Offer Form */}
        <div className="lg:col-span-5">
          <div className="bg-white border border-black/10 rounded-xl p-6 sticky top-24">
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFECE6] rounded-lg mb-5">
              <button
                type="button"
                onClick={() => {
                  setTab('viewing');
                  setEmailPreview(null);
                }}
                className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  tab === 'viewing'
                    ? 'bg-[#14281D] text-white'
                    : 'text-[#525E57] hover:text-[#111814]'
                }`}
              >
                Book a Viewing
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('offer');
                  setEmailPreview(null);
                  if (!offerAmount) {
                    setOfferAmount(String(Math.round(property.priceINR * 0.96)));
                  }
                }}
                className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  tab === 'offer'
                    ? 'bg-[#14281D] text-white'
                    : 'text-[#525E57] hover:text-[#111814]'
                }`}
              >
                Make an Offer
              </button>
            </div>

            {emailPreview ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-[#14281D] font-semibold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-[#16A34A]" aria-hidden="true" />
                  <span>
                    {tab === 'viewing' ? 'Viewing Request Confirmed' : 'Offer Submitted to Seller'}
                  </span>
                </div>

                <div className="bg-[#F8F7F4] border border-black/10 rounded-lg p-4 space-y-2 text-xs">
                  <p className="font-semibold text-[#14281D]">{emailPreview.subject}</p>
                  <p className="text-[#525E57]">To: {emailPreview.recipientEmail}</p>
                  <div className="pt-2 border-t border-black/8 space-y-1.5 text-[#111814]">
                    {emailPreview.bodyLines.map((line, i) => (
                      <p key={i}>{line}</p>
                    ))}
                  </div>
                  <p className="pt-2 text-[11px] text-[#525E57]">{emailPreview.brandFooter}</p>
                </div>

                <button
                  type="button"
                  onClick={() => setEmailPreview(null)}
                  className="w-full py-2.5 rounded-lg border border-black/15 text-xs font-semibold hover:bg-[#EFECE6] cursor-pointer"
                >
                  Submit Another Request
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="detail-inq-name" className="block text-xs font-medium mb-1">
                    Full Name
                  </label>
                  <input
                    id="detail-inq-name"
                    type="text"
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Your name"
                    className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                  />
                  {errors.buyerName && (
                    <p className="text-xs text-[#DC2626] mt-1">{errors.buyerName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="detail-inq-email" className="block text-xs font-medium mb-1">
                    Email Address
                  </label>
                  <input
                    id="detail-inq-email"
                    type="email"
                    value={buyerEmail}
                    onChange={(e) => setBuyerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                  />
                  {errors.buyerEmail && (
                    <p className="text-xs text-[#DC2626] mt-1">{errors.buyerEmail}</p>
                  )}
                </div>

                {tab === 'viewing' ? (
                  <div>
                    <label htmlFor="detail-inq-date" className="block text-xs font-medium mb-1">
                      Preferred Tour Date
                    </label>
                    <div className="relative flex items-center">
                      <Calendar
                        className="w-4 h-4 text-[#525E57] absolute left-3 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="detail-inq-date"
                        type="date"
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        className="w-full h-10 pl-9 pr-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="detail-inq-offer" className="block text-xs font-medium mb-1">
                      Offer Amount (INR)
                    </label>
                    <div className="relative flex items-center">
                      <IndianRupee
                        className="w-4 h-4 text-[#525E57] absolute left-3 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="detail-inq-offer"
                        type="number"
                        value={offerAmount}
                        onChange={(e) => setOfferAmount(e.target.value)}
                        className="w-full h-10 pl-9 pr-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono tabular-nums"
                      />
                    </div>
                    {offerAmount && Number(offerAmount) > 0 && (
                      <p className="text-[11px] text-[#525E57] mt-1 tabular-nums">
                        Formatted: {formatINR(Number(offerAmount), property.intent)}
                      </p>
                    )}
                    {errors.offerAmountINR && (
                      <p className="text-xs text-[#DC2626] mt-1">{errors.offerAmountINR}</p>
                    )}
                  </div>
                )}

                <div>
                  <label htmlFor="detail-inq-msg" className="block text-xs font-medium mb-1">
                    Note for Seller &amp; NESTIVA Advisor
                  </label>
                  <textarea
                    id="detail-inq-msg"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      tab === 'viewing'
                        ? 'Preferred time window or title questions...'
                        : 'Financing readiness, closing timeline...'
                    }
                    className="w-full p-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                  />
                  {errors.message && (
                    <p className="text-xs text-[#DC2626] mt-1">{errors.message}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 rounded-lg bg-[#B5CE4B] hover:bg-[#A3BE37] disabled:opacity-60 text-[#111E16] text-sm font-semibold transition-colors cursor-pointer"
                >
                  {submitting
                    ? 'Submitting...'
                    : tab === 'viewing'
                      ? 'Confirm Viewing Request'
                      : 'Submit Formal Offer'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
