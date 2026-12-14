import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSearchParams, Link } from 'react-router-dom';
import axios from 'axios';
import { CheckCircle2, Car, Calendar, User, ShieldCheck, MessageCircle, Banknote } from 'lucide-react';
import { bookingSchema } from '../utils/validationSchemas';
import { useAuth } from '../context/AuthContext';
import { buildBookingWhatsAppLink } from '../utils/whatsapp';

function Book() {
  const { user, config } = useAuth();
  const [searchParams] = useSearchParams();
  const packages = config?.packages || [];
  const locations = config?.settings?.locations || ['Delhi NCR', 'Mumbai', 'Bengaluru'];
  const brands = config?.settings?.vehicleBrands || ['Hyundai', 'Maruti Suzuki', 'Tata', 'Toyota'];

  const [createdResult, setCreatedResult] = useState(null);
  const [serverError, setServerError] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponMsg, setCouponMsg] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      customer: {
        name: user?.name || '',
        email: user?.email || '',
        phone: user?.phone || '',
      },
      vehicle: {
        brand: brands[0] || '',
        model: '',
        variant: '',
        year: new Date().getFullYear(),
        fuelType: 'Petrol',
        transmission: 'Automatic',
        registrationNumber: '',
        vin: '',
      },
      dealerInfo: '',
      location: locations[0] || '',
      preferredDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
      preferredTime: '10:00 AM - 12:00 PM',
      package: searchParams.get('package') || packages[0]?.name || 'New Car PDI',
      additionalInstructions: '',
    },
  });

  useEffect(() => {
    if (user) {
      setValue('customer.name', user.name || '');
      setValue('customer.email', user.email || '');
      if (user.phone) setValue('customer.phone', user.phone);
    }
  }, [user, setValue]);

  useEffect(() => {
    const pkgParam = searchParams.get('package');
    if (pkgParam) setValue('package', pkgParam);
    else if (packages.length > 0 && !watch('package')) setValue('package', packages[0].name);
  }, [packages, searchParams, setValue, watch]);

  const selectedPackageName = watch('package');
  const selectedLocation = watch('location');
  const isStandardZone = /^(delhi|gurugram|gurgaon)$/i.test((selectedLocation || '').trim());
  const selectedPkgObj = packages.find((p) => p.name === selectedPackageName);
  const basePrice = selectedPkgObj?.price || 2499;
  const finalPrice = appliedCoupon ? appliedCoupon.finalAmount : basePrice;

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    setCouponMsg('');
    try {
      const res = await axios.post('/api/coupons/validate', {
        code: couponInput.trim(),
        amount: basePrice,
      });
      setAppliedCoupon(res.data);
      setCouponMsg(`Applied ${res.data.code}: -₹${res.data.discountAmount} saved!`);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponMsg(err.response?.data?.message || 'Invalid coupon');
    }
  };

  const onSubmit = async (data) => {
    setServerError('');
    try {
      const res = await axios.post('/api/bookings', {
        ...data,
        couponCode: appliedCoupon?.code || '',
      });
      setCreatedResult(res.data);
    } catch (err) {
      setServerError(err.response?.data?.message || 'Unable to submit booking. Please check fields.');
    }
  };

  if (createdResult) {
    const waTarget = config?.settings?.whatsappNumber || config?.settings?.supportPhone || '';
    const liveBookingObj = createdResult.booking;
    const whatsappHref = buildBookingWhatsAppLink(waTarget, liveBookingObj, config?.settings?.brandName);

    return (
      <div className="max-w-2xl mx-auto px-4 py-14">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-lg p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="font-display text-3xl font-bold text-slate-900 mb-2">Booking Request Received!</h1>
          <p className="text-slate-600 text-sm mb-6">Save your Booking ID below and send your booking details on WhatsApp for quick slot confirmation.</p>

          <div className="bg-slate-950 text-white rounded-2xl p-5 mb-6">
            <p className="text-xs text-slate-400 uppercase tracking-widest">Unique Booking ID</p>
            <p className="font-mono text-2xl font-bold text-orange-400 mt-1">{createdResult.bookingId}</p>
            <p className="text-xs text-slate-300 mt-2">
              {createdResult.booking?.vehicle?.brand} {createdResult.booking?.vehicle?.model} • {createdResult.booking?.package} • ₹{createdResult.booking?.amount}
            </p>
          </div>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full mb-6 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-lg shadow-emerald-600/20 transition-all"
          >
            <MessageCircle className="w-5 h-5" /> Send Booking Details on WhatsApp
          </a>
          {createdResult.whatsappAutoSent && (
            <p className="text-xs text-emerald-700 -mt-4 mb-5 font-medium">
              Automated WhatsApp alert also dispatched to business team!
            </p>
          )}

          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 mb-6 text-left">
            <h3 className="font-semibold text-slate-900 text-sm mb-1.5 flex items-center gap-2">
              <Banknote className="w-4 h-4 text-orange-600" /> Base Fee: ₹{createdResult.booking?.amount}{!/^(delhi|gurugram|gurgaon)$/i.test((createdResult.booking?.location || '').trim()) ? ' + Travel Charges' : ''} (Pay on Inspection / Direct UPI)
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              No online advance payment is charged on this page. Standard pricing applies within Delhi &amp; Gurugram only (outstation locations incur extra travel charges confirmed on call/WhatsApp). Payment is collected via UPI or Cash during/after inspection.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <Link to={`/track?id=${createdResult.bookingId}`} className="px-6 py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold">
              Track Booking Status
            </Link>
            {user && (
              <Link to="/dashboard" className="px-6 py-3 rounded-xl border border-slate-300 text-slate-800 text-sm font-semibold">
                Go to Customer Portal
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen pb-16">
      <div className="bg-slate-950 text-white py-12 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-widest text-orange-400 mb-2">Instant Scheduling</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold">Book a Vehicle Inspection</h1>
          <p className="text-slate-400 text-sm mt-1">Provide customer, vehicle, and dealership/location details to receive your Booking ID.</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 -mt-6">
        <form onSubmit={handleSubmit(onSubmit)} className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            {serverError && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{serverError}</div>
            )}

            {/* Section 1: Customer Details */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h2 className="font-display font-bold text-slate-900 mb-4 flex items-center gap-2">
                <User className="w-4 h-4 text-orange-500" /> Customer Contact Details
              </h2>
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input {...register('customer.name')} placeholder="Abhinav Singh" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
                  {errors.customer?.name && <p className="text-xs text-red-600 mt-1">{errors.customer.name.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number *</label>
                  <input {...register('customer.phone')} placeholder="+91 9876543210" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
                  {errors.customer?.phone && <p className="text-xs text-red-600 mt-1">{errors.customer.phone.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                  <input type="email" {...register('customer.email')} placeholder="you@example.com" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
                  {errors.customer?.email && <p className="text-xs text-red-600 mt-1">{errors.customer.email.message}</p>}
                </div>
              </div>
            </div>

            {/* Section 2: Vehicle Details */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h2 className="font-display font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Car className="w-4 h-4 text-orange-500" /> Vehicle Identification
              </h2>
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Brand *</label>
                  <select {...register('vehicle.brand')} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
                    {brands.map((b) => <option key={b} value={b}>{b}</option>)}
                    <option value="Other">Other</option>
                  </select>
                  {errors.vehicle?.brand && <p className="text-xs text-red-600 mt-1">{errors.vehicle.brand.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Model *</label>
                  <input {...register('vehicle.model')} placeholder="e.g. Creta / Nexon" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
                  {errors.vehicle?.model && <p className="text-xs text-red-600 mt-1">{errors.vehicle.model.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Variant</label>
                  <input {...register('vehicle.variant')} placeholder="e.g. SX(O) IVT" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mfg Year *</label>
                  <input type="number" {...register('vehicle.year')} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
                  {errors.vehicle?.year && <p className="text-xs text-red-600 mt-1">{errors.vehicle.year.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Fuel Type *</label>
                  <select {...register('vehicle.fuelType')} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
                    {['Petrol', 'Diesel', 'Electric (EV)', 'Hybrid', 'CNG'].map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Transmission *</label>
                  <select {...register('vehicle.transmission')} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
                    {['Automatic', 'Manual', 'DCT / DSG', 'CVT / IVT', 'Single-Speed EV'].map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Reg. Number (optional)</label>
                  <input {...register('vehicle.registrationNumber')} placeholder="DL01AB1234" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">VIN / Chassis Number (optional)</label>
                  <input {...register('vehicle.vin')} placeholder="17-character VIN if available" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
                </div>
              </div>
            </div>

            {/* Section 3: Location & Schedule */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h2 className="font-display font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-orange-500" /> Location, Dealer & Schedule
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Inspection City / Location *</label>
                  <select {...register('location')} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
                    {locations.map((loc) => <option key={loc} value={loc}>{loc}</option>)}
                  </select>
                  {errors.location && <p className="text-xs text-red-600 mt-1">{errors.location.message}</p>}
                  {isStandardZone ? (
                    <p className="text-[11px] font-medium text-emerald-700 mt-1.5">
                      Standard Delhi &amp; Gurugram rate applies — no extra travel fee.
                    </p>
                  ) : (
                    <p className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mt-1.5">
                      Outside Delhi &amp; Gurugram ({selectedLocation}): Standard ₹2,499/₹3,499 rate is for Delhi &amp; Gurugram only. Extra travel charges will apply.
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Dealership / Stockyard Info</label>
                  <input {...register('dealerInfo')} placeholder="Dealership name or address" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Date *</label>
                  <input type="date" {...register('preferredDate')} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
                  {errors.preferredDate && <p className="text-xs text-red-600 mt-1">{errors.preferredDate.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Time Slot *</label>
                  <select {...register('preferredTime')} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
                    <option value="10:00 AM - 12:00 PM">10:00 AM - 12:00 PM</option>
                    <option value="12:30 PM - 02:30 PM">12:30 PM - 02:30 PM</option>
                    <option value="03:00 PM - 05:00 PM">03:00 PM - 05:00 PM</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Additional Instructions</label>
                  <textarea rows={2} {...register('additionalInstructions')} placeholder="Sales executive contact, special checks..." className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
                </div>
              </div>
            </div>
          </div>

          {/* Right Summary Sidebar */}
          <div className="lg:col-span-4 space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm sticky top-20">
              <h2 className="font-display font-bold text-slate-900 mb-4 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-orange-500" /> Select Package *
              </h2>
              <div className="space-y-2.5 mb-5">
                {packages.map((pkg) => (
                  <label
                    key={pkg._id || pkg.name}
                    className={`block p-3.5 rounded-xl border cursor-pointer transition-all ${
                      selectedPackageName === pkg.name
                        ? 'border-orange-500 bg-orange-50/70'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <input type="radio" value={pkg.name} {...register('package')} className="accent-orange-500" />
                        <span className="font-semibold text-sm text-slate-900">{pkg.name}</span>
                      </div>
                      <span className="font-bold text-sm text-slate-900">₹{pkg.price}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 pl-6">{pkg.checkpointCount || 360}+ checkpoints • {pkg.durationMinutes} mins</p>
                  </label>
                ))}
              </div>
              {errors.package && <p className="text-xs text-red-600 mb-3">{errors.package.message}</p>}

              <div className="border-t border-slate-200 pt-4 mb-4 space-y-2">
                <label className="block text-xs font-semibold text-slate-600">Have a Coupon Code?</label>
                <div className="flex gap-2">
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter code (e.g. PDI360)"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono uppercase"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                  >
                    Apply
                  </button>
                </div>
                {couponMsg && (
                  <p className={`text-xs font-medium ${appliedCoupon ? 'text-emerald-600' : 'text-red-600'}`}>{couponMsg}</p>
                )}
              </div>

              <div className="border-t border-slate-200 pt-4 mb-5 space-y-1">
                {appliedCoupon && (
                  <div className="flex justify-between text-xs text-emerald-700 font-semibold">
                    <span>Discount ({appliedCoupon.code})</span>
                    <span>-₹{appliedCoupon.discountAmount}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">{isStandardZone ? 'Total Fee' : 'Base Fee (Delhi/GGM)'}</span>
                  <span className="font-display text-2xl font-extrabold text-slate-900">
                    ₹{finalPrice}{!isStandardZone && <span className="text-xs font-bold text-amber-700 ml-1">+ Travel</span>}
                  </span>
                </div>
                <p className={`text-[11px] font-medium pt-1 ${isStandardZone ? 'text-emerald-700' : 'text-amber-800'}`}>
                  {isStandardZone
                    ? 'Valid for Delhi & Gurugram'
                    : `Extra travel charges apply for ${selectedLocation || 'outstation'} (confirmed on call/WhatsApp).`}
                </p>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm shadow-lg shadow-orange-500/20 disabled:opacity-50"
              >
                {isSubmitting ? 'Submitting Booking...' : 'Submit Inspection Booking'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Book;
