import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, ShieldCheck, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function Packages() {
  const { config } = useAuth();
  const packages = config?.packages || [];

  return (
    <div className="bg-slate-50 min-h-screen">
      <div className="bg-slate-950 text-white py-16 px-4 sm:px-6 text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-sky-400 mb-2">Packages & Pricing</p>
        <h1 className="font-display text-4xl font-bold mb-3">Inspection Packages</h1>
        <p className="text-slate-400 max-w-xl mx-auto text-sm">
          Choose the inspection plan tailored for your new car PDI, used car purchase, or EV diagnostics.
        </p>
        <div className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-semibold">
          <MapPin className="w-4 h-4 text-orange-400 shrink-0" />
          <span>Listed prices (₹2,499 / ₹3,499) are valid ONLY for Delhi &amp; Gurugram. Outside Delhi &amp; Gurugram / outstation charges apply extra.</span>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 grid md:grid-cols-3 gap-6">
        {packages.map((pkg) => (
          <div
            key={pkg._id || pkg.slug}
            className={`rounded-2xl p-6 flex flex-col justify-between ${
              pkg.isPopular
                ? 'bg-slate-950 text-white border-2 border-orange-500 shadow-xl'
                : 'bg-white text-slate-900 border border-slate-200 shadow-sm'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  pkg.isPopular ? 'bg-orange-500/20 text-orange-400' : 'bg-slate-100 text-slate-700'
                }`}>
                  {pkg.category}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                  <Clock className="w-3.5 h-3.5" /> {pkg.durationMinutes}m
                </span>
              </div>
              <h2 className="font-display text-xl font-bold mb-2">{pkg.name}</h2>
              <div className="text-3xl font-extrabold mb-1">₹{pkg.price}</div>
              <p className={`text-[11px] font-semibold mb-3 ${pkg.isPopular ? 'text-amber-300' : 'text-orange-700'}`}>
                Valid for Delhi &amp; Gurugram only • Outstation extra
              </p>
              <p className={`text-sm mb-5 ${pkg.isPopular ? 'text-slate-300' : 'text-slate-600'}`}>{pkg.description}</p>
              <div className={`text-xs font-semibold mb-3 flex items-center gap-1.5 ${pkg.isPopular ? 'text-sky-400' : 'text-sky-700'}`}>
                <ShieldCheck className="w-4 h-4" /> {pkg.checkpointCount || 360}+ Checkpoints Included
              </div>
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
              className="w-full text-center py-3 rounded-xl font-semibold text-sm bg-orange-500 hover:bg-orange-600 text-white transition-colors"
            >
              Select Package
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Packages;
