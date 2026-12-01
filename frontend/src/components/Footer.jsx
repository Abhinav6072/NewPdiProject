import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Globe, FileText, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function Footer() {
  const { config } = useAuth();
  const s = config?.settings || {};

  return (
    <footer className="no-print bg-slate-950 text-slate-400 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-1 space-y-3">
          <div className="flex items-center gap-3">
            <img src="/logo.jpg" alt={s.brandName || 'PDI 360 Points'} className="h-12 w-auto object-contain rounded-lg bg-black p-1" />
          </div>
          <p className="text-sm text-slate-300 font-semibold">
            PDI 360 Points – Inspect Before You Accept.
          </p>
          <p className="text-xs text-slate-400 leading-relaxed">
            {s.tagline || 'Your Car PDI Expert — Independent Pre-Delivery & Used Car Inspection Service.'}
          </p>
          <div className="inline-flex items-center gap-1.5 text-[11px] text-amber-300 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg font-mono">
            <FileText className="w-3.5 h-3.5 text-orange-400" /> GSTIN: 07GVXPK4095P1Z9
          </div>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm mb-3">Platform</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/services" className="hover:text-white">Inspection Services</Link></li>
            <li><Link to="/packages" className="hover:text-white">Packages & Pricing</Link></li>
            <li><Link to="/book" className="hover:text-white">Book Inspection</Link></li>
            <li><Link to="/track" className="hover:text-white">Track Booking</Link></li>
            <li><Link to="/verify" className="hover:text-white">Verify Report QR</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm mb-3">Company & Legal</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/about" className="hover:text-white">About Us</Link></li>
            <li><Link to="/contact" className="hover:text-white">Contact Us</Link></li>
            <li><Link to="/privacy" className="hover:text-white">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-white">Terms & Conditions</Link></li>
          </ul>
          <div className="mt-4 pt-3 border-t border-slate-900 text-xs space-y-1 text-slate-400">
            <div className="flex items-center gap-1.5 text-slate-300 font-medium">
              <Users className="w-3.5 h-3.5 text-orange-400" /> Leadership
            </div>
            <div>Founder & Proprietor: <span className="text-slate-200">Deepak Kumar</span></div>
            <div>Co-Founder: <span className="text-slate-200">Preeti Sharma</span></div>
          </div>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm mb-3">Contact & Business Info</h4>
          <ul className="space-y-2.5 text-xs sm:text-sm">
            <li className="text-slate-200 font-semibold">Registered Business: PDI 360 Points</li>
            <li className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-orange-400 shrink-0" />
              <a href="mailto:carinspection360points@gmail.com" className="hover:text-white break-all">
                {s.supportEmail || 'carinspection360points@gmail.com'}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-orange-400 shrink-0" />
              <a href="tel:+919711312556" className="hover:text-white">
                {s.supportPhone || '+91 9711312556'}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-orange-400 shrink-0" />
              <a href="https://www.pdi360points.com" target="_blank" rel="noopener noreferrer" className="hover:text-white">
                www.pdi360points.com
              </a>
            </li>
            <li className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
              <span>{s.headquartersAddress || '1, Najafgarh Extension, Najafgarh, Delhi, 110043'} (Delhi NCR & Service Cities)</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-900 py-4 px-4 sm:px-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} Registered Business: PDI 360 Points • GSTIN: 07GVXPK4095P1Z9 • Inspect Before You Accept.
      </div>
    </footer>
  );
}

export default Footer;
