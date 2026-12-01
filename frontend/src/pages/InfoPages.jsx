import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import axios from 'axios';
import { contactSchema } from '../utils/validationSchemas';
import { useAuth } from '../context/AuthContext';
import { Mail, Phone, MapPin, CheckCircle2, Award, Car, ShieldCheck, Target, ArrowRight, Globe, Users, Calendar } from 'lucide-react';
import founderDeepak from '../assets/founder-deepak.jpg';
import cofounderPreeti from '../assets/cofounder-preeti.jpg';

const EVALUATION_POINTS = [
  'Exterior body, paint quality and panel gaps',
  'Engine and transmission',
  'Suspension and braking system',
  'Electrical systems and features',
  'Tyres, wheels and battery condition',
  'Chassis and structural inspection',
  'OBD scanning and diagnostic checks',
  'Signs of accidental damage and repainting',
];

const WHY_CHOOSE_POINTS = [
  '5+ Years of Industry Experience',
  '10,000+ Cars Inspected',
  'Professional Inspection Team',
  'Detailed 360-Point Inspection',
  'Professional Inspection Equipment',
  'Transparent Inspection Reports',
  'New & Used Car Inspection Services',
  'Customer-Focused Approach',
];

export function About() {
  return (
    <div className="bg-slate-50 min-h-screen">
      {/* Dark Hero Header */}
      <section className="bg-slate-950 text-white py-16 px-4 sm:px-6 border-b border-slate-800">
        <div className="max-w-5xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-500/15 border border-orange-500/40 text-orange-300 text-xs font-bold uppercase tracking-wider mb-5">
            <Award className="w-4 h-4 text-orange-400" /> Established: 7 December 2020 • 5+ Years of Experience | 10,000+ Cars Inspected
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold leading-tight mb-4">
            About PDI 360 Points – <span className="text-orange-400">Your Trusted Car Inspection Partner</span>
          </h1>
          <p className="text-slate-300 text-lg max-w-3xl leading-relaxed">
            At PDI 360 Points, we believe that buying a new or used car should be a moment of happiness, not uncertainty.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        {/* Highlight Stats */}
        <div className="grid sm:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="font-display text-2xl font-extrabold text-slate-900">5+ Years</div>
              <div className="text-xs text-slate-500 font-medium">Established: 7 December 2020</div>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
              <Car className="w-6 h-6" />
            </div>
            <div>
              <div className="font-display text-2xl font-extrabold text-slate-900">10,000+</div>
              <div className="text-xs text-slate-500 font-medium">Cars Successfully Inspected</div>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="font-display text-2xl font-extrabold text-slate-900">360° Audit</div>
              <div className="text-xs text-slate-500 font-medium">Independent & Unbiased PDI</div>
            </div>
          </div>
        </div>

        {/* Our Journey & Story */}
        <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-9 shadow-sm space-y-5 text-slate-700 leading-relaxed">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">Our Journey</h2>
              <p className="text-xs text-slate-500 mt-0.5">Making car buying safer, smarter & more transparent</p>
            </div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-50 border border-orange-200 text-orange-700 text-xs font-bold self-start sm:self-auto">
              <Calendar className="w-3.5 h-3.5" /> Established: 7 December 2020
            </div>
          </div>

          <p>
            <strong>PDI 360 Points</strong> began its journey on <strong>7 December 2020</strong> with a vision to make car buying safer, smarter and more transparent.
          </p>
          <p>
            Since our establishment, we have continuously worked towards providing reliable and professional car inspection and Pre-Delivery Inspection (PDI) services.
          </p>
          <p>
            With over <strong>5 years of industry experience</strong> and more than <strong>10,000+ cars inspected</strong>, we continue to help customers make confident car-buying decisions.
          </p>
          <p>
            We are an independent car inspection and Pre-Delivery Inspection (PDI) service provider dedicated to protecting customers from hidden defects, accidental damage, paint issues, mechanical problems and other unexpected surprises before taking vehicle delivery.
          </p>
        </div>

        {/* Leadership Team: Founder & Co-Founder */}
        <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-9 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-7">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-orange-600 mb-1">
                <Users className="w-4 h-4" /> Leadership
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">Meet Our Founders</h2>
            </div>
            <p className="text-xs text-slate-500">Driving transparency & trust across every vehicle inspection</p>
          </div>

          <div className="grid sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
            {[
              {
                name: 'Deepak Kumar',
                role: 'Founder',
                img: founderDeepak,
                bio: 'Leads field inspection standards, diagnostic tooling, and engineering excellence with 5+ years of hands-on automotive PDI expertise.',
              },
              {
                name: 'Preeti Sharma',
                role: 'Co-Founder',
                img: cofounderPreeti,
                bio: 'Heads operations, customer experience, and quality assurance ensuring transparent, timely inspection reports for every car buyer.',
              },
            ].map((leader) => (
              <div key={leader.name} className="rounded-3xl p-[2px] bg-gradient-to-br from-orange-500/50 via-slate-300 to-sky-500/50 shadow-md">
                <div className="bg-white rounded-[22px] p-5 h-full flex flex-col items-center text-center">
                  <div className="w-full max-w-[260px] aspect-[4/5] rounded-2xl overflow-hidden border-2 border-slate-200 shadow-sm mb-4 bg-slate-900">
                    <img
                      src={leader.img}
                      alt={`${leader.name} — ${leader.role}`}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <span className="px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-700 text-[11px] font-bold uppercase tracking-wider mb-2">
                    {leader.role}
                  </span>
                  <h3 className="font-display text-xl font-bold text-slate-900">{leader.name}</h3>
                  <p className="text-xs text-slate-500 font-medium mb-2">PDI 360 Points</p>
                  <p className="text-xs text-slate-600 leading-relaxed">{leader.bio}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 360-Degree Inspection Scope */}
        <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-9 shadow-sm">
          <h2 className="font-display text-2xl font-bold text-slate-900 mb-2">Detailed 360-Degree Evaluation</h2>
          <p className="text-sm text-slate-600 mb-6">
            Our team of experienced automobile inspectors uses professional inspection tools and a detailed 360-degree inspection process to evaluate important vehicle components, including:
          </p>
          <div className="grid sm:grid-cols-2 gap-3.5">
            {EVALUATION_POINTS.map((pt) => (
              <div key={pt} className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-800">
                <CheckCircle2 className="w-4 h-4 text-orange-500 shrink-0" />
                <span>{pt}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Mission & Commitment */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-slate-950 text-white rounded-3xl p-7 border border-slate-800 space-y-3">
            <div className="inline-flex items-center gap-2 text-orange-400 text-xs font-bold uppercase tracking-wider">
              <Target className="w-4 h-4" /> Our Mission
            </div>
            <h3 className="font-display text-xl font-bold">Empowering Every Car Buyer</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Our mission is to make every car buyer aware, confident and informed by providing professional, transparent and reliable car inspection services.
            </p>
          </div>

          <div className="bg-white rounded-3xl p-7 border border-slate-200 shadow-sm space-y-3">
            <div className="inline-flex items-center gap-2 text-sky-600 text-xs font-bold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" /> Our Commitment
            </div>
            <h3 className="font-display text-xl font-bold text-slate-900">Satisfaction & Transparency</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              At PDI 360 Points, customer satisfaction and transparency are our priorities. We aim to help you understand your vehicle's condition before making the final delivery decision.
            </p>
          </div>
        </div>

        {/* Why Choose PDI 360 Points */}
        <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-9 shadow-sm">
          <h2 className="font-display text-2xl font-bold text-slate-900 mb-6">Why Choose PDI 360 Points?</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {WHY_CHOOSE_POINTS.map((item) => (
              <div key={item} className="p-4 rounded-2xl bg-orange-50/60 border border-orange-200 text-sm font-semibold text-slate-900 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Tagline Banner */}
        <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 text-white rounded-3xl p-8 sm:p-10 text-center border border-slate-800 space-y-4">
          <p className="text-lg sm:text-xl font-semibold text-amber-300">
            Don't just take delivery of your dream car. Make sure it's worth it!
          </p>
          <h3 className="font-display text-2xl sm:text-3xl font-extrabold">
            PDI 360 Points – Inspect Before You Accept.
          </h3>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link to="/book" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm">
              Book Inspection Now <ArrowRight className="w-4 h-4" />
            </Link>
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-300 bg-slate-800/80 px-4 py-2.5 rounded-xl border border-slate-700">
              <Globe className="w-4 h-4 text-sky-400" /> www.pdi360points.com
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Contact() {
  const { config } = useAuth();
  const s = config?.settings || {};
  const [ticketId, setTicketId] = useState('');
  const [serverError, setServerError] = useState('');
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(contactSchema),
  });

  const onSubmit = async (data) => {
    setServerError('');
    try {
      const res = await axios.post('/api/public/contact', data);
      setTicketId(res.data.ticketId);
      reset();
    } catch (err) {
      setServerError(err.response?.data?.message || 'Failed to submit inquiry');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 grid lg:grid-cols-12 gap-10">
      <div className="lg:col-span-5 space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-orange-600 mb-2">Support Desk</p>
          <h1 className="font-display text-3xl font-bold text-slate-900 mb-3">Contact PDI 360 Points</h1>
          <p className="text-sm text-slate-600">Questions about an upcoming PDI, dealer coordination, or fleet inspections? Reach out directly or send us a ticket.</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3.5 text-sm">
          <div className="pb-3 border-b border-slate-100">
            <div className="font-display font-bold text-slate-900 text-base">PDI 360 Points</div>
            <div className="text-xs text-slate-500 mt-0.5">Registered Business: <strong className="text-slate-800">PDI 360 Points</strong></div>
            <div className="inline-block mt-1.5 font-mono text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-0.5 rounded">
              GSTIN: 07GVXPK4095P1Z9
            </div>
          </div>
          <div className="text-xs text-slate-600 space-y-1">
            <div>Founder & Proprietor: <strong className="text-slate-900">Deepak Kumar</strong></div>
            <div>Co-Founder: <strong className="text-slate-900">Preeti Sharma</strong></div>
          </div>
          <div className="flex items-center gap-3 pt-1">
            <Mail className="w-4 h-4 text-orange-500 shrink-0" />
            <a href="mailto:carinspection360points@gmail.com" className="hover:text-orange-600 font-medium break-all">
              {s.supportEmail || 'carinspection360points@gmail.com'}
            </a>
          </div>
          <div className="flex items-center gap-3">
            <Phone className="w-4 h-4 text-orange-500 shrink-0" />
            <a href="tel:+919711312556" className="hover:text-orange-600 font-medium">
              {s.supportPhone || '+91 9711312556'}
            </a>
          </div>
          <div className="flex items-center gap-3">
            <Globe className="w-4 h-4 text-orange-500 shrink-0" />
            <a href="https://www.pdi360points.com" target="_blank" rel="noopener noreferrer" className="hover:text-orange-600 font-medium">
              www.pdi360points.com
            </a>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="w-4 h-4 text-orange-500 mt-0.5 shrink-0" />
            <div>
              <div>{s.headquartersAddress || '1, Najafgarh Extension, Najafgarh, Delhi, 110043'}</div>
              <div className="text-xs text-slate-500 mt-0.5">Service Area: Delhi NCR and other available service locations.</div>
            </div>
          </div>
          <p className="pt-2 border-t border-slate-100 text-xs font-bold text-orange-600">
            PDI 360 Points – Inspect Before You Accept.
          </p>
        </div>
      </div>

      <div className="lg:col-span-7 bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
        {ticketId && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" /> Inquiry created! Reference Ticket ID: <strong>{ticketId}</strong>
          </div>
        )}
        {serverError && <div className="mb-4 p-3 rounded-xl bg-red-50 text-red-700 text-sm">{serverError}</div>}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input {...register('name')} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input type="email" {...register('email')} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone (optional)</label>
              <input {...register('phone')} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Booking ID (optional)</label>
              <input {...register('bookingId')} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
            <input {...register('subject')} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            {errors.subject && <p className="text-xs text-red-600 mt-1">{errors.subject.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Message</label>
            <textarea rows={4} {...register('message')} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            {errors.message && <p className="text-xs text-red-600 mt-1">{errors.message.message}</p>}
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl bg-slate-950 hover:bg-slate-800 text-white font-semibold text-sm disabled:opacity-50"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Support Request'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function Privacy() {
  const sections = [
    {
      num: '1. Introduction',
      body: [
        'Welcome to PDI 360 Points. We respect your privacy and are committed to protecting your personal information. This Privacy Policy explains how we collect, use, store and protect your information when you visit our website or use our car inspection and Pre-Delivery Inspection (PDI) services.',
      ],
    },
    {
      num: '2. Information We Collect',
      body: ['When you contact us or book an inspection, we may collect:'],
      bullets: [
        'Customer Name',
        'Mobile Number',
        'Email Address',
        'Vehicle Make and Model',
        'Vehicle Registration Number (if required)',
        'Vehicle Location',
        'Preferred Inspection Date and Time',
        'Other information voluntarily shared by customers',
      ],
    },
    {
      num: '3. How We Use Your Information',
      body: ['We use the collected information for:'],
      bullets: [
        'Processing PDI and car inspection bookings.',
        'Contacting customers regarding appointments.',
        'Providing inspection reports and service updates.',
        'Responding to customer inquiries.',
        'Improving our services and customer experience.',
        'Sending service-related communication.',
      ],
      after: 'We will not use your personal information for unrelated purposes without an appropriate legal basis or consent where required.',
    },
    {
      num: '4. Sharing of Information',
      body: [
        "PDI 360 Points does not sell or rent customers' personal information.",
        'We may share relevant information with authorized inspection team members, service providers or technology partners only when necessary to provide our services or operate our website, subject to appropriate safeguards.',
        'We may also disclose information when required by applicable law.',
      ],
    },
    {
      num: '5. Data Security',
      body: [
        'We take reasonable technical and organizational measures to protect customer information against unauthorized access, misuse, loss or disclosure.',
        'However, no method of online data transmission or electronic storage is completely secure.',
      ],
    },
    {
      num: '6. Cookies and Website Analytics',
      body: [
        'Our website may use cookies and analytics tools to understand website traffic, improve performance and enhance user experience.',
        'You can manage cookies through your browser settings. Some website features may not work properly if cookies are disabled.',
      ],
    },
    {
      num: '7. Third-Party Services',
      body: [
        'Our website may use third-party services such as Google Analytics, Google Ads, Google Maps or WhatsApp to improve communication, marketing and customer experience.',
        'These services may process information according to their own privacy policies.',
      ],
    },
    {
      num: '8. Data Retention',
      body: [
        'We retain customer information only for as long as reasonably necessary for providing services, maintaining business records, resolving disputes and complying with applicable legal requirements.',
      ],
    },
    {
      num: '9. Your Privacy Rights',
      body: ['Subject to applicable laws, you may request to:'],
      bullets: [
        'Access your personal information.',
        'Correct inaccurate information.',
        'Request deletion of your personal information.',
        'Withdraw consent where processing is based on consent.',
        'Raise concerns regarding the use of your information.',
      ],
    },
    {
      num: '10. Children\'s Privacy',
      body: [
        'Our services are intended for adults. We do not knowingly collect personal information from children without appropriate consent as required by law.',
      ],
    },
    {
      num: '11. Changes to This Privacy Policy',
      body: [
        'PDI 360 Points reserves the right to update this Privacy Policy from time to time. Any changes will be published on this page with an updated effective date.',
      ],
    },
  ];

  return (
    <div className="bg-slate-50 min-h-screen">
      <section className="bg-slate-950 text-white py-14 px-4 sm:px-6 border-b border-slate-800">
        <div className="max-w-4xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-widest text-orange-400 mb-2">Legal & Data Protection</p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold">Privacy Policy – PDI 360 Points</h1>
          <p className="text-slate-400 text-sm mt-2">Effective Date: {new Date().getFullYear()} • Delhi NCR, India</p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-5">
        {sections.map((sec) => (
          <div key={sec.num} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-2.5">
            <h2 className="font-display text-lg font-bold text-slate-900">{sec.num}</h2>
            {sec.body.map((p, idx) => (
              <p key={idx} className="text-sm text-slate-600 leading-relaxed">{p}</p>
            ))}
            {sec.bullets && (
              <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                {sec.bullets.map((b) => <li key={b}>{b}</li>)}
              </ul>
            )}
            {sec.after && <p className="text-sm text-slate-600 leading-relaxed pt-1">{sec.after}</p>}
          </div>
        ))}

        {/* 12. Contact Us */}
        <div className="bg-slate-950 text-white rounded-3xl border border-slate-800 p-7 space-y-3">
          <h2 className="font-display text-xl font-bold text-orange-400">12. Contact Us</h2>
          <p className="text-sm text-slate-300">
            If you have any questions about this Privacy Policy or the handling of your personal information, please contact us:
          </p>
          <div className="grid sm:grid-cols-2 gap-3 text-sm pt-2">
            <div><span className="text-slate-400">Business Name:</span> <strong>PDI 360 Points</strong></div>
            <div><span className="text-slate-400">Email:</span> <strong>carinspection360points@gmail.com</strong></div>
            <div><span className="text-slate-400">Phone:</span> <strong>+91 9711312556</strong></div>
            <div><span className="text-slate-400">Website:</span> <strong>https://www.pdi360points.com</strong></div>
            <div className="sm:col-span-2"><span className="text-slate-400">Location:</span> <strong>Delhi NCR, India</strong></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Terms() {
  const sections = [
    {
      num: '1. Introduction',
      body: [
        'Welcome to PDI 360 Points. These Terms & Conditions govern your use of our website and car inspection services, including Pre-Delivery Inspection (PDI) and used car inspection services.',
        'By accessing our website or booking our services, you agree to these Terms & Conditions.',
      ],
    },
    {
      num: '2. Our Services',
      body: [
        'PDI 360 Points provides independent vehicle inspection services for new and used cars.',
        'Our inspection services may include:',
      ],
      bullets: [
        'Exterior and interior inspection.',
        'Paint quality and repaint detection.',
        'Engine and transmission inspection.',
        'Suspension and braking system checks.',
        'Electrical system and feature checks.',
        'Tyre and battery condition checks.',
        'Chassis and structural inspection.',
        'OBD scanning and diagnostic checks.',
        'Signs of accidental damage and visible defects.',
      ],
      after: 'The scope of inspection depends on the selected service package, vehicle accessibility and inspection conditions.',
    },
    {
      num: '3. Booking and Appointment',
      bullets: [
        'Customers must provide accurate booking information.',
        'Inspection appointments are subject to availability.',
        'Customers should confirm the vehicle location, model and preferred inspection time.',
        'Any change in appointment should be communicated in advance.',
        'Inspection may be rescheduled due to unavoidable circumstances, weather conditions or location-related issues.',
      ],
    },
    {
      num: '4. Inspection Process',
      bullets: [
        'Our inspection team will conduct checks using available professional tools and inspection methods.',
        'Inspection is generally performed on the vehicle\'s accessible components.',
        'Certain components may not be inspected if they are inaccessible or require dismantling.',
        'We do not dismantle major vehicle components as part of a standard inspection unless specifically agreed.',
        'Customers are encouraged to be present during the inspection whenever possible.',
      ],
    },
    {
      num: '5. Inspection Report',
      bullets: [
        'An inspection report will be prepared based on observations made during the inspection.',
        'Reports reflect the vehicle\'s condition at the time of inspection only.',
        'The report is intended to help customers make informed decisions.',
        'An inspection report is not a guarantee of the vehicle\'s future performance, reliability or condition.',
        'Hidden or inaccessible defects may not always be identifiable during a standard inspection.',
      ],
    },
    {
      num: '6. Limitation of Inspection',
      body: [
        'PDI 360 Points provides a visual, functional and diagnostic inspection within the agreed scope of service.',
        'We do not guarantee the detection of every existing or future defect, including concealed mechanical, electrical, structural or electronic problems.',
        'An inspection does not replace manufacturer warranty, authorized service centre inspection or statutory certification.',
      ],
    },
    {
      num: '7. Customer Responsibilities',
      body: ['Customers are responsible for:'],
      bullets: [
        'Providing correct vehicle and booking details.',
        'Arranging access to the vehicle at the agreed location.',
        'Obtaining necessary permission from the dealer or vehicle owner.',
        'Ensuring the vehicle is available at the scheduled time.',
        'Sharing relevant vehicle information when requested.',
      ],
    },
    {
      num: '8. Payment Terms',
      bullets: [
        'Inspection charges must be paid according to the agreed booking terms.',
        'Any additional charges, if applicable, will be communicated to the customer in advance.',
        'The inspection service may be withheld until the agreed payment requirements are fulfilled.',
      ],
    },
    {
      num: '9. Cancellation and Rescheduling',
      bullets: [
        'Customers should inform us as early as possible if they wish to cancel or reschedule an appointment.',
        'Cancellation and refund eligibility will be governed by our Refund & Cancellation Policy.',
        'If our team cannot attend due to unavoidable circumstances, an alternative appointment may be offered.',
      ],
    },
    {
      num: '10. Limitation of Liability',
      body: [
        'PDI 360 Points provides independent inspection services to help customers understand the observed condition of a vehicle at the time of inspection.',
        'We are not responsible for:',
      ],
      bullets: [
        'Defects that develop after the inspection.',
        'Hidden defects that could not reasonably be identified within the inspection scope.',
        'Mechanical or electrical failures occurring after inspection.',
        'Changes or repairs made to the vehicle after inspection.',
        'Dealer delivery delays or disputes between customers and vehicle dealers.',
        'Decisions made by customers based on the inspection report.',
      ],
      after: 'Nothing in these Terms excludes or limits liability where such exclusion or limitation is prohibited under applicable law.',
    },
    {
      num: '11. Independent Inspection Service',
      body: [
        'PDI 360 Points operates as an independent vehicle inspection service provider.',
        'Unless expressly stated, we are not affiliated with, endorsed by or authorized by any vehicle manufacturer, dealership or automobile brand.',
        'All vehicle brand names and trademarks belong to their respective owners.',
      ],
    },
    {
      num: '12. Intellectual Property',
      body: [
        'All website content, logos, designs, inspection formats, reports and other materials belonging to PDI 360 Points are protected by applicable intellectual property laws.',
        'Unauthorized copying, reproduction or commercial use is prohibited.',
      ],
    },
    {
      num: '13. Privacy Policy',
      body: [
        'Customer information will be collected, processed and protected in accordance with our Privacy Policy and applicable data protection laws.',
      ],
    },
    {
      num: '14. Changes to Terms',
      body: [
        'PDI 360 Points reserves the right to update or modify these Terms & Conditions when required.',
        'Updated terms will be published on our website with the revised effective date.',
      ],
    },
    {
      num: '15. Governing Law and Jurisdiction',
      body: [
        'These Terms & Conditions shall be governed by the applicable laws of India.',
        'Subject to applicable law, disputes shall be subject to the jurisdiction of competent courts in Delhi, India.',
      ],
    },
  ];

  return (
    <div className="bg-slate-50 min-h-screen">
      <section className="bg-slate-950 text-white py-14 px-4 sm:px-6 border-b border-slate-800">
        <div className="max-w-4xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-widest text-orange-400 mb-2">Service Agreement</p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold">Terms & Conditions – PDI 360 Points</h1>
          <p className="text-slate-400 text-sm mt-2">Effective Date: {new Date().getFullYear()} • Governed by the Laws of India (Delhi Jurisdiction)</p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-5">
        {sections.map((sec) => (
          <div key={sec.num} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-2.5">
            <h2 className="font-display text-lg font-bold text-slate-900">{sec.num}</h2>
            {sec.body && sec.body.map((p, idx) => (
              <p key={idx} className="text-sm text-slate-600 leading-relaxed">{p}</p>
            ))}
            {sec.bullets && (
              <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                {sec.bullets.map((b) => <li key={b}>{b}</li>)}
              </ul>
            )}
            {sec.after && <p className="text-sm text-slate-600 leading-relaxed pt-1">{sec.after}</p>}
          </div>
        ))}

        {/* 16. Contact Information */}
        <div className="bg-slate-950 text-white rounded-3xl border border-slate-800 p-7 space-y-3">
          <h2 className="font-display text-xl font-bold text-orange-400">16. Contact Information</h2>
          <p className="text-sm text-slate-300">
            For questions or assistance regarding these Terms & Conditions, please contact us:
          </p>
          <div className="grid sm:grid-cols-2 gap-3 text-sm pt-2">
            <div><span className="text-slate-400">Registered Business:</span> <strong>PDI 360 Points</strong></div>
            <div><span className="text-slate-400">GSTIN:</span> <strong className="font-mono">07GVXPK4095P1Z9</strong></div>
            <div><span className="text-slate-400">Founder & Proprietor:</span> <strong>Deepak Kumar</strong></div>
            <div><span className="text-slate-400">Co-Founder:</span> <strong>Preeti Sharma</strong></div>
            <div><span className="text-slate-400">Email:</span> <strong>carinspection360points@gmail.com</strong></div>
            <div><span className="text-slate-400">Phone:</span> <strong>+91 9711312556</strong></div>
            <div><span className="text-slate-400">Website:</span> <strong>https://www.pdi360points.com</strong></div>
            <div><span className="text-slate-400">Service Area:</span> <strong>Delhi NCR and other available service locations.</strong></div>
          </div>
          <p className="pt-3 border-t border-slate-800 text-amber-300 font-semibold text-sm">
            PDI 360 Points – Inspect Before You Accept.
          </p>
        </div>
      </div>
    </div>
  );
}
