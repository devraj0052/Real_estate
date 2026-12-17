import { useState } from 'react';
import { ArrowRight, CheckCircle2, Mail, MapPin, ShieldCheck } from 'lucide-react';
import { INDIA_JOURNAL_ARTICLES } from '../data/seedCatalog';
import { LocationSelector } from './LocationSelector';
import { PropertyImage } from './PropertyImage';
import type { AgentProfile, CityItem, StateItem } from '../types/nestiva';

interface AboutAndServicesProps {
  agents: AgentProfile[];
  states: StateItem[];
  cities: CityItem[];
  onExploreProperties: () => void;
  onListProperty: () => void;
  onContactSubmit: (payload: {
    name: string;
    email: string;
    state: string;
    city: string;
    message: string;
  }) => Promise<void> | void;
}

const SERVICES = [
  {
    index: '01.',
    title: 'Buyer Advisory & RERA Due Diligence',
    detail:
      'Independent title checks, RERA registration verification, carpet-area audits, and state-wise stamp duty planning before you commit.',
  },
  {
    index: '02.',
    title: 'Seller Valuation & Private Showings',
    detail:
      'Data-backed pricing benchmarks across Gujarat, Maharashtra, Karnataka, Delhi NCR, and emerging Indian corridors with screened buyer walkthroughs.',
  },
  {
    index: '03.',
    title: 'Commercial & Industrial Corridors',
    detail:
      'Dedicated advisory for commercial offices, retail high-streets, godowns, factories, and NA industrial plots across India.',
  },
  {
    index: '04.',
    title: 'Escrow Coordination & Registration Desk',
    detail:
      'End-to-end documentation support from Memorandum of Understanding to Sub-Registrar execution with clear milestone tracking.',
  },
];

export function AboutAndServices({
  agents,
  states,
  cities,
  onExploreProperties,
  onListProperty,
  onContactSubmit,
}: AboutAndServicesProps) {
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactState, setContactState] = useState('Gujarat');
  const [contactCity, setContactCity] = useState('Ahmedabad');
  const [contactMsg, setContactMsg] = useState('');
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSent, setContactSent] = useState(false);

  const handleContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (contactName.trim().length < 2) {
      setContactError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
      setContactError('Please enter a valid email address.');
      return;
    }
    if (contactMsg.trim().length < 6) {
      setContactError('Please include a brief note about your property requirement.');
      return;
    }
    setContactError(null);
    await onContactSubmit({
      name: contactName.trim(),
      email: contactEmail.trim(),
      state: contactState,
      city: contactCity || 'Ahmedabad',
      message: contactMsg.trim(),
    });
    setContactSent(true);
    setContactName('');
    setContactEmail('');
    setContactMsg('');
  };

  return (
    <>
      {/* Deep Emerald Editorial About Band */}
      <section id="about" className="bg-[#14281D] text-white py-20 sm:py-24">
        <div className="max-w-[1360px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-6 relative min-h-[360px] rounded-xl overflow-hidden">
            <PropertyImage
              imageKey="atrium_interior"
              alt="Double-height timber and stone living atrium curated by NESTIVA"
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-5 right-5 bg-[#F8F7F4] text-[#111814] rounded-lg px-5 py-4 max-w-[240px] shadow-lg">
              <p className="font-display text-3xl font-semibold text-[#14281D] tabular-nums">
                28 + 8
              </p>
              <p className="text-xs text-[#525E57] leading-snug mt-1">
                Indian States &amp; Union Territories supported from our Gujarat headquarters
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-wider uppercase text-[#B5CE4B] mb-3">
              About NESTIVA
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold leading-tight tracking-tight text-white [text-wrap:balance] mb-6">
              A different kind of property experience
            </h2>
            <p className="text-base text-white/80 leading-relaxed mb-4">
              Headquartered in Gujarat, NESTIVA brings architectural rigor and transparent title
              verification to buyers and sellers across India—spanning studio apartments, villas,
              and bungalows alongside commercial offices, godowns, factories, and industrial plots.
            </p>
            <p className="text-base text-white/80 leading-relaxed mb-8">
              Whether your budget is ₹25 Lakh or ₹15 Crore+, filter by exact custom limits, compare
              multiple Indian cities, and connect directly with verified regional advisors.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onExploreProperties}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#B5CE4B] hover:bg-[#A3BE37] text-[#111E16] text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>Browse All Properties</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onListProperty}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-white/25 hover:border-white/50 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                <span>List Your Property</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="max-w-[1360px] mx-auto px-6 py-16 sm:py-20">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-medium tracking-wider uppercase text-[#525E57] mb-2">
            Advisory Services
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#111814] tracking-tight [text-wrap:balance]">
            Built for transparent buying, selling, and title clarity
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8 border-t border-black/10 pt-8">
          {SERVICES.map((service) => (
            <div key={service.index} className="pb-8 border-b border-black/8">
              <p className="font-mono text-xs text-[#525E57] mb-2">{service.index}</p>
              <h3 className="font-display text-xl font-semibold text-[#111814] mb-2">
                {service.title}
              </h3>
              <p className="text-sm text-[#525E57] leading-relaxed">{service.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Verified Advisors */}
      <section id="agents" className="bg-[#EFECE6] py-16 sm:py-20">
        <div className="max-w-[1360px] mx-auto px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium tracking-wider uppercase text-[#525E57] mb-2">
                Verified Advisors
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#111814] tracking-tight">
                Regional Specialists Across India
              </h2>
            </div>
            <p className="text-sm text-[#525E57] max-w-md">
              Every NESTIVA advisor holds an active RERA registration verified by our compliance desk.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {agents.map((agent) => (
              <article
                key={agent.uid}
                className="bg-white border border-black/8 rounded-xl p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14281D]">
                      <MapPin className="w-3.5 h-3.5 text-[#525E57]" aria-hidden="true" />
                      <span>
                        {agent.city}, {agent.state}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#14281D]">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                      <span>Verified</span>
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#111814]">
                    {agent.name}
                  </h3>
                  <p className="text-xs font-medium text-[#525E57] mt-1">{agent.specialty}</p>
                  {agent.bio && (
                    <p className="text-sm text-[#525E57] leading-relaxed mt-3">{agent.bio}</p>
                  )}
                </div>

                <div className="pt-4 border-t border-black/8 flex items-center justify-between text-xs text-[#525E57] tabular-nums">
                  <span className="font-mono truncate max-w-[200px]">{agent.reraLicense}</span>
                  <span className="whitespace-nowrap shrink-0">
                    {agent.activeListingsCount} active
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Journal & Contact Desk */}
      <section id="contact" className="max-w-[1360px] mx-auto px-6 py-16 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-6">
            <p className="text-xs font-medium tracking-wider uppercase text-[#525E57] mb-2">
              NESTIVA Journal
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#111814] mb-6">
              Indian Real Estate Notes
            </h2>
            <div className="space-y-6 divide-y divide-black/8">
              {INDIA_JOURNAL_ARTICLES.map((article, idx) => (
                <article key={article.id} className={idx > 0 ? 'pt-6' : ''}>
                  <p className="text-xs text-[#525E57] mb-1.5">
                    {article.category} · {article.date} · {article.readTime}
                  </p>
                  <h3 className="font-display text-lg font-semibold text-[#111814] mb-1.5">
                    {article.title}
                  </h3>
                  <p className="text-sm text-[#525E57] leading-relaxed">{article.excerpt}</p>
                </article>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="bg-white border border-black/10 rounded-xl p-6 sm:p-8">
              <p className="text-xs font-medium tracking-wider uppercase text-[#525E57] mb-2">
                Private Consultation
              </p>
              <h2 className="font-display text-2xl font-semibold text-[#111814] mb-2">
                Speak with the NESTIVA Advisory Desk
              </h2>
              <p className="text-sm text-[#525E57] mb-6">
                Schedule a site tour or valuation anywhere in Gujarat or across India.
              </p>

              {contactSent ? (
                <div className="bg-[#EFECE6] rounded-lg p-6 text-[#111814]">
                  <div className="flex items-center gap-2 text-[#14281D] font-semibold mb-2">
                    <CheckCircle2 className="w-5 h-5 text-[#16A34A]" aria-hidden="true" />
                    <span>Inquiry logged with NESTIVA</span>
                  </div>
                  <p className="text-sm text-[#525E57] mb-4">
                    Our {contactCity}, {contactState} advisory desk has recorded your consultation
                    request.
                  </p>
                  <button
                    type="button"
                    onClick={() => setContactSent(false)}
                    className="text-xs font-semibold text-[#14281D] underline cursor-pointer"
                  >
                    Send another inquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleContact} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="contact-name" className="block text-xs font-medium text-[#111814] mb-1">
                        Full Name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Aarav Shah"
                        className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-email" className="block text-xs font-medium text-[#111814] mb-1">
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                      />
                    </div>
                  </div>

                  <LocationSelector
                    states={states}
                    cities={cities}
                    stateValue={contactState}
                    cityValue={contactCity}
                    allowAllIndia={false}
                    allowCustomEntry={false}
                    idPrefix="contact"
                    onChange={({ state, city }) => {
                      setContactState(state);
                      setContactCity(city);
                    }}
                  />

                  <div>
                    <label htmlFor="contact-message" className="block text-xs font-medium text-[#111814] mb-1">
                      Requirement Details
                    </label>
                    <textarea
                      id="contact-message"
                      rows={3}
                      value={contactMsg}
                      onChange={(e) => setContactMsg(e.target.value)}
                      placeholder="Share preferred property type, custom budget range, or selling timeline..."
                      className="w-full p-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                    />
                  </div>

                  {contactError && (
                    <p role="alert" className="text-xs font-medium text-[#DC2626]">
                      {contactError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-[#14281D] hover:bg-[#1E392A] text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <Mail className="w-4 h-4" aria-hidden="true" />
                    <span>Request Callback</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
