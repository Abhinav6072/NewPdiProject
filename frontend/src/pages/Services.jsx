import React from 'react';
import { Link } from 'react-router-dom';
import { Wrench, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function Services() {
  const { config } = useAuth();
  const categories = config?.categories || [];

  return (
    <div className="bg-slate-50 min-h-screen">
      <div className="bg-slate-950 text-white py-16 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-widest text-orange-400 mb-2">Inspection Scope</p>
          <h1 className="font-display text-4xl font-bold mb-3">Complete {categories.length || 15}-Category Vehicle Diagnostics</h1>
          <p className="text-slate-400 max-w-2xl">
            Every inspection follows standardized, configurable checkpoints across mechanical, electrical, paint, OBD software, and documentation systems.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((c, idx) => (
            <div key={c._id || c.name} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                  <Wrench className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-slate-400">#{String(idx + 1).padStart(2, '0')}</span>
              </div>
              <h3 className="font-display font-bold text-lg text-slate-900 mb-2">{c.name}</h3>
              <p className="text-sm text-slate-600">{c.description}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 bg-white border border-slate-200 rounded-2xl p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <ShieldCheck className="w-10 h-10 text-emerald-600 shrink-0" />
            <div>
              <h3 className="font-display font-bold text-slate-900">Need a customized dealership or fleet PDI?</h3>
              <p className="text-sm text-slate-600">Select a package or book an inspection directly with instant booking confirmation.</p>
            </div>
          </div>
          <Link to="/book" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm shrink-0">
            Book Now <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Services;
