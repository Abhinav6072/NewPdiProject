import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck, CheckCircle2, ArrowRight, Wrench, FileCheck2,
  Cpu, MapPin, Star, ChevronDown, PhoneCall, Clock, Sparkles, Search, MessageCircle, Tag,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { buildQuickWhatsAppChatLink } from '../utils/whatsapp';
import heroBanner from '../assets/hero-banner.jpg';
import ReviewCarousel from '../components/ReviewCarousel';

function Home() {
  const { config } = useAuth();
  const settings = config?.settings || {};
  const packages = config?.packages || [];
  const categories = config?.categories || [];
  const activeCoupons = config?.coupons || [];
  const activeBanners = (settings.heroBanners || []).filter((b) => b.isActive);
  const activeOffers = (settings.offers || []).filter((o) => o.isActive);
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div className="bg-slate-50">
      {/* 1. Main Home Hero Section with Crisp Full-Bleed Background Banner */}
      <section className="relative overflow-hidden bg-black text-white min-h-[500px] lg:min-h-[600px] flex items-end lg:items-center">
        <img
          src={heroBanner}
          alt="PDI 360 POINTS — Your Car, Our Expertise"
          className="absolute inset-0 w-full h-full object-cover object-right md:object-center"
        />
        {/* Subtle directional scrim only on left/bottom so the car & inspector artwork stays crystal clear */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 lg:hidden" />

        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20">
          <div className="max-w-xl bg-black/55 backdrop-blur-md border border-white/15 rounded-3xl p-6 sm:p-8 shadow-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-600/20 border border-red-500/40 text-xs font-semibold text-red-300 uppercase tracking-wider mb-4">
              <Sparkles className="w-3.5 h-3.5 text-orange-400" />
              {settings.brandName || 'PDI 360 points'} • {categories.length || 15}-Category Diagnostics
            </div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.1] mb-4">
              Inspect Every Detail <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-orange-400 to-amber-300">
                Before You Take Delivery
              </span>
            </h1>
            <p className="text-slate-200 text-sm sm:text-base leading-relaxed mb-6">
              Certified PDI engineers verify paint depth, ECU/OBD telemetry, AC & heater, accidental history, tyres, and documents right at the dealership or your doorstep.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/book"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-600/30 transition-all text-sm"
              >
                Book Inspection Now <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/track"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-semibold bg-white/10 hover:bg-white/20 border border-white/25 text-white backdrop-blur-sm transition-all text-sm"
              >
                <Search className="w-4 h-4 text-sky-400" /> Track Booking
              </Link>
              <a
                href={buildQuickWhatsAppChatLink(settings.whatsappNumber || settings.supportPhone, settings.brandName)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-semibold bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-lg transition-all text-sm"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp
              </a>
            </div>
            <div className="mt-5 pt-4 border-t border-white/15 flex items-center justify-between text-xs text-slate-300">
              <span>QR-Verified Digital PDF Reports</span>
              <Link to="/verify" className="text-sky-400 hover:underline font-semibold">Verify a Report →</Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Strategic Light Strip — Value Proposition */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            [ShieldCheck, `${categories.length || 15} Inspection Modules`, 'Exterior, Paint, Engine, OBD, AC & Heater, Accidental Checkup'],
            [Cpu, 'OBD-II & Paint Gauges', 'Digital micron meters & live ECU diagnostic checks'],
            [FileCheck2, 'Admin-Reviewed PDFs', 'Every report audited & QR-verified before publishing'],
            [Clock, '10-Stage Live Tracking', 'Real-time updates from assignment to report release'],
          ].map(([Icon, title, desc]) => (
            <div key={title} className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 text-sm">{title}</h3>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Admin-Managed Promotional Banners, Coupons & Special Offers */}
      {(activeBanners.length > 0 || activeOffers.length > 0 || activeCoupons.length > 0) && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 space-y-6">
          {activeBanners.length > 0 && (
            <div className={`grid gap-6 ${activeBanners.length > 1 ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
              {activeBanners.map((b, idx) => (
                <div
                  key={idx}
                  className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 text-white p-7 sm:p-9 border border-slate-800 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-6"
                >
                  <div className="space-y-3">
                    {b.badge && (
                      <span className="inline-block px-3 py-1 rounded-full bg-orange-500/20 text-orange-400 text-xs font-bold uppercase tracking-wider">
                        {b.badge}
                      </span>
                    )}
                    <h3 className="font-display text-2xl font-bold">{b.title}</h3>
                    {b.subtitle && <p className="text-slate-300 text-sm max-w-xl">{b.subtitle}</p>}
                    <Link
                      to={b.ctaLink || '/book'}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold"
                    >
                      {b.ctaText || 'Book Now'} <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                  {b.imageUrl && (
                    <img
                      src={b.imageUrl}
                      alt={b.title}
                      className="w-full sm:w-48 h-36 object-cover rounded-2xl border border-slate-700 shrink-0"
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          {(activeOffers.length > 0 || activeCoupons.length > 0) && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeCoupons.map((c) => (
                <div key={c._id} className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl border-2 border-dashed border-orange-400 p-5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-orange-600">
                        <Tag className="w-3.5 h-3.5" /> {c.discountType === 'percent' ? `${c.discountValue}% OFF` : `FLAT ₹${c.discountValue} OFF`}
                      </span>
                      {c.expiresAt && <span className="text-[11px] text-slate-500">Till {new Date(c.expiresAt).toLocaleDateString()}</span>}
                    </div>
                    <h4 className="font-display font-bold text-slate-900">{c.title}</h4>
                    {c.minOrderAmount > 0 && <p className="text-xs text-slate-600 mt-1">Min. booking ₹{c.minOrderAmount}</p>}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-orange-200/70">
                    <span className="font-mono text-xs font-extrabold bg-white text-slate-900 border border-orange-300 px-2.5 py-1 rounded-lg">
                      CODE: {c.code}
                    </span>
                    <Link to="/book" className="text-xs font-bold text-orange-600 hover:underline">
                      Apply at Booking →
                    </Link>
                  </div>
                </div>
              ))}
              {activeOffers.map((o, idx) => (
                <div key={idx} className="bg-white rounded-2xl border-2 border-dashed border-orange-300 p-5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-600">
                        <Tag className="w-3.5 h-3.5" /> {o.discountText || 'Special Offer'}
                      </span>
                      {o.validTill && <span className="text-[11px] text-slate-400">Valid: {o.validTill}</span>}
                    </div>
                    <h4 className="font-display font-bold text-slate-900">{o.title}</h4>
                    {o.description && <p className="text-xs text-slate-600 mt-1">{o.description}</p>}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    {o.code ? (
                      <span className="font-mono text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-lg">
                        CODE: {o.code}
                      </span>
                    ) : <span />}
                    <Link to="/book" className="text-xs font-bold text-orange-600 hover:underline">
                      Claim Offer →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 3. Inspection Service Overview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-orange-600 mb-2">Comprehensive Coverage</p>
            <h2 className="font-display text-3xl font-bold text-slate-900">{categories.length || 15}-Category Inspection Architecture</h2>
          </div>
          <Link to="/services" className="text-sm font-semibold text-sky-600 hover:text-sky-700 inline-flex items-center gap-1">
            View all inspection categories <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {(categories.length > 0 ? categories : [
            { name: 'Exterior & Paint', description: 'Digital micron thickness & body panel fitment checks.' },
            { name: 'Engine & Mechanical', description: 'Fluids, mounts, leaks, suspension & brake evaluation.' },
            { name: 'AC & Heater Checklist', description: 'Cooling vent temp, heater & blower airflow checks.' },
            { name: 'Accidental Car Checkup', description: 'Pillar, apron, chassis weld & airbag integrity check.' },
          ]).map((cat) => (
            <div key={cat.name} className="bg-white rounded-2xl p-6 border border-slate-200 hover:border-orange-300 hover:shadow-md transition-all">
              <div className="w-9 h-9 rounded-lg bg-slate-900 text-orange-400 flex items-center justify-center mb-4">
                <Wrench className="w-4 h-4" />
              </div>
              <h3 className="font-display font-bold text-slate-900 mb-1.5">{cat.name}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{cat.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. How It Works (4-Step Process) */}
      <section className="bg-slate-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-bold uppercase tracking-widest text-sky-400 mb-2">Customer Journey</p>
            <h2 className="font-display text-3xl font-bold">How Our Inspection Workflow Works</h2>
          </div>
          <div className="grid md:grid-cols-4 gap-6">
            {[
              ['01', 'Book Online', 'Choose package, vehicle details, dealer/home location, and preferred time slot.'],
              ['02', 'Inspector Assigned', 'A certified field engineer is assigned and dispatched to inspect the vehicle.'],
              ['03', 'Multi-Point Audit', `All ${categories.length || 15} categories evaluated with photo evidence, OBD scan, and scoring.`],
              ['04', 'Approved Report', 'Admin audits the inspection, then publishes your QR-verified PDF report.'],
            ].map(([num, title, desc]) => (
              <div key={num} className="bg-slate-950/70 border border-slate-800 rounded-2xl p-6">
                <span className="font-display text-3xl font-extrabold text-orange-500">{num}</span>
                <h3 className="font-display font-bold text-lg mt-3 mb-2">{title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Inspection Packages (Live from MongoDB) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-bold uppercase tracking-widest text-orange-600 mb-2">Transparent Packages</p>
          <h2 className="font-display text-3xl font-bold text-slate-900">Choose Your Inspection Plan</h2>
          <p className="text-slate-600 text-sm mt-2">All packages and prices are centrally managed in the Admin Panel.</p>
          <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold">
            <MapPin className="w-4 h-4 text-orange-600 shrink-0" />
            <span>Base pricing applies strictly for <strong>Delhi &amp; Gurugram</strong> only. Extra travel charges apply for outstation / other cities.</span>
          </div>
        </div>
        <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {packages.map((pkg) => (
            <div
              key={pkg._id || pkg.slug}
              className={`rounded-2xl p-6 flex flex-col justify-between transition-all ${pkg.isPopular
                ? 'bg-slate-950 text-white border-2 border-orange-500 shadow-xl'
                : 'bg-white text-slate-900 border border-slate-200 shadow-sm'
                }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${pkg.isPopular ? 'bg-orange-500/20 text-orange-400' : 'bg-slate-100 text-slate-600'
                    }`}>
                    {pkg.checkpointCount || 360}+ Checkpoints
                  </span>
                  {pkg.isPopular && (
                    <span className="text-[11px] font-bold uppercase text-amber-400">Most Popular</span>
                  )}
                </div>
                <h3 className="font-display text-xl font-bold mb-1">{pkg.name}</h3>
                <div className="text-3xl font-extrabold mb-1">
                  ₹{pkg.price}
                  <span className={`text-xs font-normal ml-1 ${pkg.isPopular ? 'text-slate-400' : 'text-slate-500'}`}>
                    / {pkg.durationMinutes} mins
                  </span>
                </div>
                <p className={`text-[11px] font-semibold mb-3 ${pkg.isPopular ? 'text-amber-300' : 'text-orange-700'}`}>
                  Delhi &amp; Gurugram only • Outstation travel charges extra
                </p>
                <p className={`text-sm mb-5 leading-relaxed ${pkg.isPopular ? 'text-slate-300' : 'text-slate-600'}`}>
                  {pkg.description}
                </p>
                <ul className="space-y-2 mb-6">
                  {(pkg.highlights || []).map((h) => (
                    <li key={h} className="flex items-start gap-2 text-xs">
                      <CheckCircle2 className={`w-4 h-4 shrink-0 ${pkg.isPopular ? 'text-orange-400' : 'text-emerald-600'}`} />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                to={`/book?package=${encodeURIComponent(pkg.name)}`}
                className={`w-full text-center py-2.5 rounded-xl font-semibold text-sm transition-colors ${pkg.isPopular
                  ? 'bg-orange-500 hover:bg-orange-600 text-white'
                  : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
              >
                Book {pkg.name}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* 6. About PDI 360 Points Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 sm:p-10 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-700 text-xs font-bold uppercase tracking-wider">
              Established: 7 December 2020 • 5+ Years Experience | 10,000+ Cars Inspected
            </div>
            <h2 className="font-display text-3xl font-extrabold text-slate-900">
              About PDI 360 Points – Your Trusted Car Inspection Partner
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              PDI 360 Points began its journey on 7 December 2020 with a vision to make car buying safer, smarter and more transparent. With over 5 years of industry experience and 10,000+ cars inspected, our independent engineers protect you from hidden defects, accidental damage, paint issues, and mechanical surprises before taking delivery.
            </p>
            <p className="text-sm font-semibold text-slate-800">
              Don't just take delivery of your dream car. Make sure it's worth it! — <span className="text-orange-600">Inspect Before You Accept.</span>
            </p>
            <div className="pt-1 flex flex-wrap gap-3">
              <Link to="/about" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-sm font-semibold">
                Read More About Us <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/book" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold">
                Book 360° PDI
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3 text-xs">
            {[
              '5+ Years Experience',
              '10,000+ Cars Inspected',
              '360-Point Inspection',
              'OBD & Paint Diagnostics',
              'Accidental & Repaint Check',
              'Transparent PDF Reports',
              'New & Used Car PDI',
              'Customer-Focused Team',
            ].map((item) => (
              <div key={item} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-orange-500 shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Brands & Service Locations */}
      <section className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-10">
          <div>
            <h3 className="font-display text-xl font-bold text-slate-900 mb-4">Supported Vehicle Brands</h3>
            <div className="flex flex-wrap gap-2">
              {(settings.vehicleBrands || []).map((b) => (
                <span key={b} className="px-3.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-sm font-medium border border-slate-200">
                  {b}
                </span>
              ))}
            </div>
          </div>
          <div>
            <h3 className="font-display text-xl font-bold text-slate-900 mb-4">Active Service Coverage Cities</h3>
            <div className="flex flex-wrap gap-2">
              {(settings.locations || []).map((loc) => (
                <span key={loc} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-50 text-sky-800 text-sm font-medium border border-sky-200">
                  <MapPin className="w-3.5 h-3.5 text-sky-600" /> {loc}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. Auto-Sliding Verified Customer Reviews Showcase */}
      <ReviewCarousel />

      {/* 8. FAQs & Highlight Feedback */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-4">
          <p className="text-xs font-bold uppercase tracking-widest text-orange-600">Verified Experiences</p>
          <h2 className="font-display text-2xl font-bold text-slate-900">Customer Feedback</h2>
          {(settings.testimonials || []).map((t, i) => (
            <div key={i} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-1 text-amber-400 mb-2">
                {Array.from({ length: t.rating || 5 }).map((_, idx) => <Star key={idx} className="w-4 h-4 fill-current" />)}
              </div>
              <p className="text-sm text-slate-700 italic mb-3">"{t.quote}"</p>
              <div className="text-xs font-semibold text-slate-900">{t.customerName}</div>
              <div className="text-xs text-slate-500">{t.vehicle} • {t.city}</div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-7">
          <p className="text-xs font-bold uppercase tracking-widest text-sky-600 mb-1">FAQs</p>
          <h2 className="font-display text-2xl font-bold text-slate-900 mb-5">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {(settings.faqs || []).map((faq, idx) => (
              <div key={idx} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between font-semibold text-sm text-slate-900"
                >
                  {faq.question}
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === idx && (
                  <div className="px-5 pb-4 text-sm text-slate-600 border-t border-slate-100 pt-3">
                    {faq.answer}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Contact / CTA Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div className="bg-slate-950 text-white rounded-3xl p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-6 border border-slate-800">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold mb-2">Ready to schedule your inspection?</h2>
            <p className="text-slate-400 text-sm">Book in under 2 minutes or reach out to our support team.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/book" className="px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 font-semibold text-sm text-white">
              Book Inspection
            </Link>
            <a
              href={buildQuickWhatsAppChatLink(settings.whatsappNumber || settings.supportPhone, settings.brandName)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 font-semibold text-sm text-white"
            >
              <MessageCircle className="w-4 h-4" /> Book on WhatsApp
            </a>
            <Link to="/contact" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold text-sm text-white">
              <PhoneCall className="w-4 h-4 text-sky-400" /> Contact Support
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
