import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  ShieldAlert, BarChart3, Calendar, FileCheck2, Megaphone, Sliders,
  Sparkles, Plus, Trash2, Eye, MessageCircle, ExternalLink, LogOut,
  Tag, Image as ImageIcon, Upload, TicketPercent, Wand2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ReportViewer from '../components/ReportViewer';
import { buildBookingWhatsAppLink } from '../utils/whatsapp';

const STATUS_OPTIONS = [
  'Pending', 'Confirmed', 'Inspector Assigned', 'Inspection In Progress',
  'Inspection Submitted', 'Under Admin Review', 'Approved', 'Report Published',
  'Completed', 'Cancelled',
];

function fileToCompressedDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 1280;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function AdminDashboard() {
  const { user, logout, refreshConfig } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const [manageSubTab, setManageSubTab] = useState('settings');

  const [overview, setOverview] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingFilter, setBookingFilter] = useState('');
  const [reports, setReports] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [users, setUsers] = useState([]);
  const [packages, setPackages] = useState([]);
  const [categories, setCategories] = useState([]);
  const [checkpoints, setCheckpoints] = useState([]);
  const [payments, setPayments] = useState([]);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [tickets, setTickets] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [settings, setSettings] = useState(null);
  const [locationsText, setLocationsText] = useState('');
  const [brandsText, setBrandsText] = useState('');

  const [aiInsights, setAiInsights] = useState(null);
  const [previewReport, setPreviewReport] = useState(null);
  const [reviewRemarks, setReviewRemarks] = useState('');
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [toast, setToast] = useState('');

  const [newUser, setNewUser] = useState({ name: '', email: '', phone: '', password: '', roleName: 'Inspector', specialty: '', assignedLocations: '' });
  const [newPkg, setNewPkg] = useState({ name: '', slug: '', category: 'New Car PDI', price: 2499, durationMinutes: 90, checkpointCount: 360, description: '' });
  const [newCp, setNewCp] = useState({ categoryId: '', title: '', severityWeight: 2 });
  const [newBanner, setNewBanner] = useState({ title: '', subtitle: '', badge: 'Special Offer', imageUrl: '', ctaText: 'Book Now', ctaLink: '/book', isActive: true });
  const [newOffer, setNewOffer] = useState({ title: '', code: '', discountText: '', description: '', validTill: '', isActive: true });
  const [newCoupon, setNewCoupon] = useState({ code: '', title: '', discountType: 'flat', discountValue: 300, minOrderAmount: 1000, maxDiscount: 0, expiresAt: '' });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4500);
  };

  const loadAll = useCallback(async () => {
    try {
      const [ov, bk, rp, cpns, us, pk, cp, py, tk, au, st] = await Promise.all([
        axios.get('/api/admin/overview'),
        axios.get(`/api/bookings/all?search=${encodeURIComponent(bookingSearch)}&status=${encodeURIComponent(bookingFilter)}`),
        axios.get('/api/reports/admin/queue'),
        axios.get('/api/coupons'),
        axios.get('/api/admin/users'),
        axios.get('/api/admin/packages'),
        axios.get('/api/admin/checkpoints'),
        axios.get('/api/payments/all'),
        axios.get('/api/admin/tickets'),
        axios.get('/api/admin/audit-logs'),
        axios.get('/api/admin/settings'),
      ]);
      setOverview(ov.data);
      setBookings(bk.data.bookings || []);
      setReports(rp.data.reports || []);
      setCoupons(cpns.data.coupons || []);
      setUsers(us.data.users || []);
      setPackages(pk.data.packages || []);
      setCategories(cp.data.categories || []);
      setCheckpoints(cp.data.checkpoints || []);
      if (cp.data.categories?.length && !newCp.categoryId) {
        setNewCp((prev) => ({ ...prev, categoryId: cp.data.categories[0]._id }));
      }
      setPayments(py.data.payments || []);
      setTotalRevenue(py.data.totalRevenue || 0);
      setTickets(tk.data.tickets || []);
      setAuditLogs(au.data.auditLogs || []);
      setSettings(st.data.settings || null);
      setLocationsText((st.data.settings?.locations || []).join(', '));
      setBrandsText((st.data.settings?.vehicleBrands || []).join(', '));
    } catch (err) {
      showToast(err.response?.data?.message || 'Error loading admin data');
    }
  }, [bookingSearch, bookingFilter, newCp.categoryId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const inspectors = users.filter((u) => u.roleName === 'Inspector' && u.isActive);

  const persistSettings = async (updatedSettings, successMsg = 'Saved live to website!') => {
    try {
      const res = await axios.put('/api/admin/settings', updatedSettings);
      setSettings(res.data.settings);
      setLocationsText((res.data.settings?.locations || []).join(', '));
      setBrandsText((res.data.settings?.vehicleBrands || []).join(', '));
      await refreshConfig();
      showToast(successMsg);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save settings');
    }
  };

  const handleBannerImageUpload = async (file) => {
    if (!file) return;
    setUploadingBanner(true);
    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      const res = await axios.post('/api/upload/image', { imageData: dataUrl, folder: 'pdi360_banners' });
      setNewBanner((prev) => ({ ...prev, imageUrl: res.data.url }));
      showToast(res.data.storage === 'cloudinary' ? 'Uploaded to Cloudinary CDN!' : (res.data.note || 'Banner image ready!'));
    } catch (err) {
      showToast(err.response?.data?.message || 'Banner upload failed');
    } finally {
      setUploadingBanner(false);
    }
  };

  const generateCoupon = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post('/api/coupons', {
        ...newCoupon,
        expiresAt: newCoupon.expiresAt || null,
      });
      setNewCoupon({ code: '', title: '', discountType: 'flat', discountValue: 300, minOrderAmount: 1000, maxDiscount: 0, expiresAt: '' });
      showToast(`Coupon ${res.data.coupon.code} generated & live!`);
      await refreshConfig();
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to generate coupon');
    }
  };

  const navItems = [
    ['overview', '1. Dashboard', BarChart3],
    ['bookings', '2. Bookings', Calendar],
    ['promotions', '3. Coupons & Banners', Megaphone],
    ['reports', '4. Reports Queue', FileCheck2],
    ['manage', '5. Team, Pricing & Settings', Sliders],
  ];

  if (!user || user.role !== 'Admin') {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col lg:flex-row">
      {/* Simple, Clear Standalone Admin Sidebar */}
      <aside className="no-print w-full lg:w-64 bg-slate-950 text-white shrink-0 flex flex-col justify-between border-r border-slate-800">
        <div>
          <div className="px-5 py-5 border-b border-slate-800 flex items-center gap-3">
            <img src="/logo.jpg" alt="PDI 360 points" className="h-11 w-auto object-contain rounded-lg bg-black p-0.5 shrink-0" />
            <div>
              <div className="text-[11px] text-sky-400 font-bold uppercase tracking-wider">Admin Panel</div>
              <div className="text-[11px] text-slate-400">Manage Entire Site</div>
            </div>
          </div>

          <div className="p-3 border-b border-slate-800/80">
            <Link
              to="/"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition-colors"
            >
              <ExternalLink className="w-4 h-4" /> Switch to Client Website
            </Link>
          </div>

          <nav className="p-3 space-y-1.5 flex lg:block overflow-x-auto gap-1.5">
            {navItems.map(([key, label, Icon]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`shrink-0 w-auto lg:w-full flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-xs font-semibold transition-all ${
                  tab === key ? 'bg-orange-500 text-white shadow' : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" /> {label}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800">
          <div className="text-[11px] text-slate-400 mb-2 truncate">{user?.email}</div>
          <button
            onClick={async () => { await logout(); navigate('/admin/login'); }}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-red-500/20 text-slate-300 hover:text-red-400 text-xs font-semibold"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">
              {navItems.find((n) => n[0] === tab)?.[1] || 'Dashboard'}
            </h1>
            <p className="text-xs text-slate-500">Manage bookings, website banners, coupons, inspectors, and company settings.</p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={async () => { const res = await axios.post('/api/ai/analytics-summary'); setAiInsights(res.data); }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold"
            >
              <Sparkles className="w-3.5 h-3.5 text-orange-400" /> AI Insights
            </button>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold"
            >
              <ExternalLink className="w-3.5 h-3.5 text-sky-600" /> Open Client Site
            </Link>
          </div>
        </header>

        <main className="p-5 sm:p-6 space-y-6 flex-1">
          {toast && <div className="p-3.5 rounded-xl bg-slate-900 text-white text-sm shadow">{toast}</div>}

          {aiInsights && (
            <div className="p-5 rounded-2xl bg-sky-50 border border-sky-200 text-sm text-slate-800">
              <div className="flex items-center justify-between mb-1">
                <strong className="text-sky-900 flex items-center gap-1.5"><Sparkles className="w-4 h-4" /> AI Business Summary ({aiInsights.provider})</strong>
                <button onClick={() => setAiInsights(null)} className="text-xs text-slate-500">Close</button>
              </div>
              <p>{aiInsights.summary}</p>
            </div>
          )}

          {/* 1. DASHBOARD OVERVIEW */}
          {tab === 'overview' && overview && (
            <div className="space-y-6">
              {/* Quick Shortcuts */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <button onClick={() => setTab('promotions')} className="p-4 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white text-left shadow-sm">
                  <TicketPercent className="w-5 h-5 mb-2" />
                  <div className="font-bold text-sm">Generate Coupon</div>
                  <div className="text-[11px] text-orange-100">Create discount codes</div>
                </button>
                <button onClick={() => setTab('promotions')} className="p-4 rounded-2xl bg-slate-950 hover:bg-slate-800 text-white text-left shadow-sm">
                  <Megaphone className="w-5 h-5 mb-2 text-sky-400" />
                  <div className="font-bold text-sm">Add Banner / Offer</div>
                  <div className="text-[11px] text-slate-300">Update home page live</div>
                </button>
                <button onClick={() => setTab('bookings')} className="p-4 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-left shadow-sm">
                  <Calendar className="w-5 h-5 mb-2 text-orange-500" />
                  <div className="font-bold text-sm text-slate-900">Assign Inspector</div>
                  <div className="text-[11px] text-slate-500">{overview.kpis.pendingBookings} pending jobs</div>
                </button>
                <button onClick={() => setTab('reports')} className="p-4 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-left shadow-sm">
                  <FileCheck2 className="w-5 h-5 mb-2 text-emerald-600" />
                  <div className="font-bold text-sm text-slate-900">Approve Reports</div>
                  <div className="text-[11px] text-slate-500">{overview.kpis.pendingReports} awaiting review</div>
                </button>
              </div>

              {/* KPI Numbers */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  ['Total Bookings', overview.kpis.totalBookings],
                  ['Today Bookings', overview.kpis.todaysBookings],
                  ['Active Inspectors', overview.kpis.activeInspectors],
                  ['Total Revenue', `₹${overview.kpis.totalRevenue}`],
                ].map(([k, v]) => (
                  <div key={k} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                    <div className="text-xs text-slate-500">{k}</div>
                    <div className="font-display text-2xl font-extrabold text-slate-900 mt-1">{v}</div>
                  </div>
                ))}
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <h3 className="font-display font-bold text-slate-900 mb-3">Recent Bookings</h3>
                  <div className="space-y-2 text-xs">
                    {(overview.recentBookings || []).map((b) => (
                      <div key={b._id} className="flex justify-between p-3 rounded-xl bg-slate-50">
                        <div>
                          <strong className="font-mono">{b.bookingId}</strong> — {b.vehicle?.brand} {b.vehicle?.model}
                          <div className="text-slate-500">{b.customer?.name} • {b.location}</div>
                        </div>
                        <span className="font-semibold text-orange-600">{b.status}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <h3 className="font-display font-bold text-slate-900 mb-3">Recent Activity</h3>
                  <div className="space-y-2 text-xs max-h-72 overflow-y-auto">
                    {auditLogs.slice(0, 10).map((log) => (
                      <div key={log._id} className="flex justify-between p-2.5 rounded-xl bg-slate-50">
                        <div>
                          <strong className="text-slate-800">{log.action}</strong>
                          <span className="text-slate-500 ml-2">{log.actorEmail}</span>
                        </div>
                        <span className="text-slate-400">{new Date(log.createdAt).toLocaleTimeString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. BOOKINGS */}
          {tab === 'bookings' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <input
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  placeholder="Search Booking ID, customer, vehicle..."
                  className="flex-1 min-w-[220px] px-4 py-2.5 rounded-xl border bg-white text-sm"
                />
                <select
                  value={bookingFilter}
                  onChange={(e) => setBookingFilter(e.target.value)}
                  className="px-4 py-2.5 rounded-xl border bg-white text-sm"
                >
                  <option value="">All Statuses</option>
                  {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b text-slate-500 uppercase">
                    <tr>
                      <th className="p-3.5">Booking</th>
                      <th className="p-3.5">Customer & Vehicle</th>
                      <th className="p-3.5">Package & Slot</th>
                      <th className="p-3.5">Assign Inspector</th>
                      <th className="p-3.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bookings.map((b) => (
                      <tr key={b._id}>
                        <td className="p-3.5 font-mono font-bold">
                          {b.bookingId}
                          <div className="text-[11px] font-sans text-emerald-700 flex items-center gap-2 mt-0.5">
                            <span>{b.paymentStatus} ₹{b.amount} {b.couponCode ? `(${b.couponCode})` : ''}</span>
                            {b.paymentStatus !== 'Paid' && (
                              <button
                                onClick={async () => {
                                  await axios.post('/api/payments/mark-paid', { bookingId: b.bookingId, gateway: 'Cash / Direct UPI' });
                                  showToast(`${b.bookingId} marked Paid`);
                                  loadAll();
                                }}
                                className="px-1.5 py-0.5 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-[10px] font-bold"
                              >
                                Mark Paid
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="p-3.5">
                          <div className="font-semibold text-slate-900">{b.customer?.name} ({b.customer?.phone})</div>
                          <div className="text-slate-500">{b.vehicle?.brand} {b.vehicle?.model} • {b.location}</div>
                          <a
                            href={buildBookingWhatsAppLink(b.customer?.phone, b, settings?.brandName)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 mt-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                          >
                            <MessageCircle className="w-3 h-3" /> WhatsApp Customer
                          </a>
                        </td>
                        <td className="p-3.5">
                          <div>{b.package}</div>
                          <div className="text-slate-500">{new Date(b.preferredDate).toLocaleDateString()} {b.preferredTime}</div>
                        </td>
                        <td className="p-3.5">
                          <select
                            value={b.assignedInspector?._id || ''}
                            onChange={async (e) => {
                              if (!e.target.value) return;
                              await axios.patch(`/api/bookings/${b.bookingId}/assign`, { inspectorId: e.target.value });
                              showToast(`Inspector assigned to ${b.bookingId}`);
                              loadAll();
                            }}
                            className="px-2.5 py-1.5 rounded-lg border bg-white"
                          >
                            <option value="">-- Select Inspector --</option>
                            {inspectors.map((ins) => (
                              <option key={ins._id} value={ins._id}>{ins.name}</option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3.5">
                          <select
                            value={b.status}
                            onChange={async (e) => {
                              await axios.patch(`/api/bookings/${b.bookingId}/status`, { status: e.target.value });
                              showToast(`Booking ${b.bookingId} → ${e.target.value}`);
                              loadAll();
                            }}
                            className="px-2.5 py-1.5 rounded-lg border bg-white font-semibold"
                          >
                            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. COUPONS, BANNERS & OFFERS STUDIO */}
          {tab === 'promotions' && settings && (
            <div className="space-y-6">
              {/* A. Coupon Generator */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display font-bold text-slate-900 flex items-center gap-2">
                      <TicketPercent className="w-5 h-5 text-orange-500" /> Generate Discount Coupons
                    </h2>
                    <p className="text-xs text-slate-500">Customers can view these on the Home page and apply them during Booking checkout.</p>
                  </div>
                </div>

                <form onSubmit={generateCoupon} className="grid sm:grid-cols-3 lg:grid-cols-6 gap-3 bg-slate-50 p-4 rounded-2xl text-xs">
                  <div className="lg:col-span-2 flex gap-1.5">
                    <input
                      placeholder="Code (leave blank = auto)"
                      value={newCoupon.code}
                      onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                      className="flex-1 px-3 py-2 rounded-lg border bg-white font-mono uppercase"
                    />
                    <button
                      type="button"
                      onClick={() => setNewCoupon({ ...newCoupon, code: 'PDI' + Math.random().toString(36).substring(2, 6).toUpperCase() })}
                      className="px-3 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 font-semibold inline-flex items-center gap-1"
                      title="Auto-generate code"
                    >
                      <Wand2 className="w-3.5 h-3.5" /> Auto
                    </button>
                  </div>
                  <input
                    required
                    placeholder="Title (e.g. Festive PDI Offer)"
                    value={newCoupon.title}
                    onChange={(e) => setNewCoupon({ ...newCoupon, title: e.target.value })}
                    className="px-3 py-2 rounded-lg border bg-white"
                  />
                  <select
                    value={newCoupon.discountType}
                    onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value })}
                    className="px-3 py-2 rounded-lg border bg-white"
                  >
                    <option value="flat">Flat ₹ Off</option>
                    <option value="percent">% Off</option>
                  </select>
                  <input
                    required
                    type="number"
                    min={1}
                    placeholder="Discount Value"
                    value={newCoupon.discountValue}
                    onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: Number(e.target.value) })}
                    className="px-3 py-2 rounded-lg border bg-white"
                  />
                  <button type="submit" className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-bold">
                    + Generate Coupon
                  </button>
                </form>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {coupons.map((c) => (
                    <div key={c._id} className="p-4 rounded-xl border border-slate-200 flex items-start justify-between gap-3 text-xs">
                      <div>
                        <span className="font-mono font-extrabold text-sm text-orange-600">{c.code}</span>
                        <div className="font-semibold text-slate-900 mt-0.5">{c.title}</div>
                        <div className="text-slate-500 mt-0.5">
                          {c.discountType === 'percent' ? `${c.discountValue}% OFF` : `₹${c.discountValue} OFF`} • Used: {c.usedCount} times
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        <button
                          onClick={async () => { await axios.patch(`/api/coupons/${c._id}`, { isActive: !c.isActive }); refreshConfig(); loadAll(); }}
                          className={`px-2.5 py-0.5 rounded-full font-semibold ${c.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}
                        >
                          {c.isActive ? 'Active' : 'Paused'}
                        </button>
                        <button
                          onClick={async () => { await axios.delete(`/api/coupons/${c._id}`); refreshConfig(); loadAll(); }}
                          className="text-red-500 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* B. Top Website Announcement Strip */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-slate-900 flex items-center gap-2">
                    <Tag className="w-4 h-4 text-orange-500" /> Top Website Announcement Bar
                  </h2>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.promoBanner?.isActive)}
                      onChange={(e) => setSettings({ ...settings, promoBanner: { ...(settings.promoBanner || {}), isActive: e.target.checked } })}
                      className="accent-orange-500 w-4 h-4"
                    />
                    Visible on Site
                  </label>
                </div>
                <div className="grid sm:grid-cols-4 gap-3 text-sm">
                  <input placeholder="Badge" value={settings.promoBanner?.badge || ''} onChange={(e) => setSettings({ ...settings, promoBanner: { ...(settings.promoBanner || {}), badge: e.target.value } })} className="px-3 py-2 rounded-xl border" />
                  <input placeholder="Offer text..." value={settings.promoBanner?.text || ''} onChange={(e) => setSettings({ ...settings, promoBanner: { ...(settings.promoBanner || {}), text: e.target.value } })} className="sm:col-span-2 px-3 py-2 rounded-xl border" />
                  <input placeholder="Button Text" value={settings.promoBanner?.ctaLabel || ''} onChange={(e) => setSettings({ ...settings, promoBanner: { ...(settings.promoBanner || {}), ctaLabel: e.target.value } })} className="px-3 py-2 rounded-xl border" />
                </div>
                <button onClick={() => persistSettings(settings, 'Top offer strip saved!')} className="px-5 py-2 rounded-xl bg-slate-950 text-white text-xs font-semibold">
                  Save Announcement Bar
                </button>
              </div>

              {/* C. Hero Banners (with Cloudinary Upload) & Text Offers */}
              <div className="grid lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <h2 className="font-display font-bold text-slate-900 flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-sky-600" /> Main Page Banners (Cloudinary Upload)
                  </h2>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await persistSettings({ ...settings, heroBanners: [...(settings?.heroBanners || []), newBanner] }, 'Banner published to Home page!');
                      setNewBanner({ title: '', subtitle: '', badge: 'Special Offer', imageUrl: '', ctaText: 'Book Now', ctaLink: '/book', isActive: true });
                    }}
                    className="space-y-2.5 bg-slate-50 p-4 rounded-xl text-xs"
                  >
                    <input required placeholder="Banner Title *" value={newBanner.title} onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })} className="w-full px-3 py-2 rounded-lg border bg-white" />
                    <input placeholder="Subtitle" value={newBanner.subtitle} onChange={(e) => setNewBanner({ ...newBanner, subtitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border bg-white" />
                    <div className="grid grid-cols-2 gap-2">
                      <input placeholder="Badge" value={newBanner.badge} onChange={(e) => setNewBanner({ ...newBanner, badge: e.target.value })} className="px-3 py-2 rounded-lg border bg-white" />
                      <input placeholder="CTA Button" value={newBanner.ctaText} onChange={(e) => setNewBanner({ ...newBanner, ctaText: e.target.value })} className="px-3 py-2 rounded-lg border bg-white" />
                    </div>
                    <div className="flex gap-2 items-center">
                      <input placeholder="Image URL or upload →" value={newBanner.imageUrl} onChange={(e) => setNewBanner({ ...newBanner, imageUrl: e.target.value })} className="flex-1 px-3 py-2 rounded-lg border bg-white" />
                      <label className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" /> {uploadingBanner ? 'Uploading...' : 'Upload'}
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => handleBannerImageUpload(e.target.files?.[0])} />
                      </label>
                    </div>
                    {newBanner.imageUrl && <img src={newBanner.imageUrl} alt="Preview" className="h-24 w-full object-cover rounded-lg border" />}
                    <button type="submit" className="w-full py-2.5 rounded-lg bg-orange-500 text-white font-semibold">+ Add Banner</button>
                  </form>

                  <div className="space-y-2">
                    {(settings.heroBanners || []).map((b, idx) => (
                      <div key={idx} className="p-3 rounded-xl border flex items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-bold text-slate-900">{b.title}</div>
                          <div className="text-slate-500">{b.subtitle}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              const list = [...settings.heroBanners];
                              list[idx] = { ...list[idx], isActive: !list[idx].isActive };
                              persistSettings({ ...settings, heroBanners: list }, 'Banner updated!');
                            }}
                            className={`px-2.5 py-1 rounded-full font-semibold ${b.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}
                          >
                            {b.isActive ? 'Live' : 'Hidden'}
                          </button>
                          <button onClick={() => persistSettings({ ...settings, heroBanners: settings.heroBanners.filter((_, i) => i !== idx) }, 'Deleted!')} className="text-red-500 p-1">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <h2 className="font-display font-bold text-slate-900 flex items-center gap-2">
                    <Megaphone className="w-4 h-4 text-orange-500" /> Text Offer Announcements
                  </h2>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await persistSettings({ ...settings, offers: [...(settings?.offers || []), newOffer] }, 'Text offer published!');
                      setNewOffer({ title: '', code: '', discountText: '', description: '', validTill: '', isActive: true });
                    }}
                    className="space-y-2.5 bg-slate-50 p-4 rounded-xl text-xs"
                  >
                    <input required placeholder="Offer Title *" value={newOffer.title} onChange={(e) => setNewOffer({ ...newOffer, title: e.target.value })} className="w-full px-3 py-2 rounded-lg border bg-white" />
                    <div className="grid grid-cols-2 gap-2">
                      <input placeholder="Optional Code" value={newOffer.code} onChange={(e) => setNewOffer({ ...newOffer, code: e.target.value })} className="px-3 py-2 rounded-lg border bg-white" />
                      <input placeholder="Highlight Badge" value={newOffer.discountText} onChange={(e) => setNewOffer({ ...newOffer, discountText: e.target.value })} className="px-3 py-2 rounded-lg border bg-white" />
                    </div>
                    <input placeholder="Description" value={newOffer.description} onChange={(e) => setNewOffer({ ...newOffer, description: e.target.value })} className="w-full px-3 py-2 rounded-lg border bg-white" />
                    <button type="submit" className="w-full py-2.5 rounded-lg bg-slate-950 text-white font-semibold">+ Add Text Offer</button>
                  </form>

                  <div className="space-y-2">
                    {(settings.offers || []).map((o, idx) => (
                      <div key={idx} className="p-3 rounded-xl border flex items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-bold text-slate-900">{o.title}</div>
                          <div className="text-slate-500">{o.description}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              const list = [...settings.offers];
                              list[idx] = { ...list[idx], isActive: !list[idx].isActive };
                              persistSettings({ ...settings, offers: list }, 'Offer updated!');
                            }}
                            className={`px-2.5 py-1 rounded-full font-semibold ${o.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}
                          >
                            {o.isActive ? 'Live' : 'Hidden'}
                          </button>
                          <button onClick={() => persistSettings({ ...settings, offers: settings.offers.filter((_, i) => i !== idx) }, 'Deleted!')} className="text-red-500 p-1">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4. REPORTS APPROVAL QUEUE */}
          {tab === 'reports' && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-2xl border">
                <input
                  value={reviewRemarks}
                  onChange={(e) => setReviewRemarks(e.target.value)}
                  placeholder="Optional Admin review remarks (for approval or requesting corrections)..."
                  className="w-full px-3.5 py-2 rounded-xl border text-sm"
                />
              </div>
              {reports.length === 0 ? (
                <div className="bg-white p-10 rounded-2xl border text-center text-slate-500 text-sm">No inspection reports submitted yet.</div>
              ) : (
                reports.map((r) => (
                  <div key={r._id} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="font-mono text-xs text-slate-500">{r.reportId} • {r.bookingId} • Inspector: {r.inspector?.name}</div>
                      <h3 className="font-display font-bold text-slate-900">
                        {r.booking?.vehicle?.brand} {r.booking?.vehicle?.model} — Score: {r.overallScore}/100 ({r.overallCondition})
                      </h3>
                      <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-700">
                        Status: {r.status} | Progress: {r.progressPercent}%
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={async () => {
                          const res = await axios.get(`/api/reports/${r.reportId}`);
                          setPreviewReport({ report: res.data.report, company: res.data.company });
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 text-slate-800 text-xs font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" /> Preview PDF
                      </button>
                      <button onClick={async () => { await axios.patch(`/api/reports/${r.reportId}/review`, { action: 'request_changes', adminRemarks: reviewRemarks }); setReviewRemarks(''); loadAll(); }} className="px-3 py-2 rounded-xl border border-amber-300 text-amber-700 text-xs font-semibold">
                        Request Changes
                      </button>
                      <button onClick={async () => { await axios.patch(`/api/reports/${r.reportId}/review`, { action: 'publish', adminRemarks: reviewRemarks }); setReviewRemarks(''); showToast('Approved & Published!'); loadAll(); }} className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold">
                        Approve & Publish
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 5. TEAM, PRICING & SETTINGS */}
          {tab === 'manage' && (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-2">
                {[
                  ['settings', 'Business, WhatsApp & Cloudinary'],
                  ['packages', 'Packages & Checkpoints'],
                  ['team', 'Inspectors & Users'],
                  ['finance', 'Payments & Tickets'],
                ].map(([k, label]) => (
                  <button
                    key={k}
                    onClick={() => setManageSubTab(k)}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold ${
                      manageSubTab === k ? 'bg-slate-950 text-white' : 'bg-white border border-slate-200 text-slate-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {manageSubTab === 'settings' && settings && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const parsedLocations = locationsText.split(',').map((s) => s.trim()).filter(Boolean);
                    const parsedBrands = brandsText.split(',').map((s) => s.trim()).filter(Boolean);
                    persistSettings(
                      { ...settings, locations: parsedLocations, vehicleBrands: parsedBrands },
                      'Company settings & locations updated live!'
                    );
                  }}
                  className="bg-white rounded-2xl border p-6 space-y-4 max-w-3xl"
                >
                  <div className="grid sm:grid-cols-2 gap-4 text-sm">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Company / Brand Name</label>
                      <input value={settings.brandName || ''} onChange={(e) => setSettings({ ...settings, brandName: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Business WhatsApp Number (e.g. 919876543210)</label>
                      <input placeholder="919876543210" value={settings.whatsappNumber || ''} onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Cloudinary Cloud Name (for CDN banner uploads)</label>
                      <input placeholder="From Cloudinary Dashboard top-left" value={settings.cloudinaryCloudName || ''} onChange={(e) => setSettings({ ...settings, cloudinaryCloudName: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Support Email</label>
                      <input value={settings.supportEmail || ''} onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Support Phone</label>
                      <input value={settings.supportPhone || ''} onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Cancellation Window (hours)</label>
                      <input type="number" value={settings.cancellationPolicyHours || 12} onChange={(e) => setSettings({ ...settings, cancellationPolicyHours: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border" />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Service Cities (comma-separated — type commas freely, then click Save)</label>
                      <textarea rows={3} value={locationsText} onChange={(e) => setLocationsText(e.target.value)} className="w-full px-3 py-2 rounded-xl border text-xs leading-relaxed" />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Vehicle Brands (comma-separated)</label>
                      <textarea rows={2} value={brandsText} onChange={(e) => setBrandsText(e.target.value)} className="w-full px-3 py-2 rounded-xl border text-xs leading-relaxed" />
                    </div>
                  </div>
                  <button type="submit" className="px-6 py-2.5 rounded-xl bg-orange-500 text-white text-sm font-semibold">Save Settings</button>
                </form>
              )}

              {manageSubTab === 'packages' && (
                <div className="grid lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-2xl border p-5 space-y-4">
                    <h3 className="font-display font-bold text-slate-900">Inspection Packages ({packages.length})</h3>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        await axios.post('/api/admin/packages', { ...newPkg, slug: newPkg.slug || newPkg.name.toLowerCase().replace(/\s+/g, '-') });
                        setNewPkg({ name: '', slug: '', category: 'New Car PDI', price: 2499, durationMinutes: 90, checkpointCount: 360, description: '' });
                        await refreshConfig();
                        loadAll();
                      }}
                      className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl"
                    >
                      <input required placeholder="Package Name" value={newPkg.name} onChange={(e) => setNewPkg({ ...newPkg, name: e.target.value })} className="px-3 py-2 rounded-lg border" />
                      <input required type="number" placeholder="Price" value={newPkg.price} onChange={(e) => setNewPkg({ ...newPkg, price: Number(e.target.value) })} className="px-3 py-2 rounded-lg border" />
                      <input required placeholder="Description" value={newPkg.description} onChange={(e) => setNewPkg({ ...newPkg, description: e.target.value })} className="col-span-2 px-3 py-2 rounded-lg border" />
                      <button type="submit" className="col-span-2 py-2 rounded-lg bg-slate-950 text-white font-semibold"><Plus className="w-3.5 h-3.5 inline" /> Add Package</button>
                    </form>
                    <div className="space-y-2">
                      {packages.map((p) => (
                        <div key={p._id} className="flex items-center justify-between p-3 rounded-xl border text-xs">
                          <div><strong>{p.name}</strong> — ₹{p.price}</div>
                          <button onClick={async () => { await axios.delete(`/api/admin/packages/${p._id}`); refreshConfig(); loadAll(); }} className="text-red-500 p-1"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border p-5 space-y-4">
                    <h3 className="font-display font-bold text-slate-900">Checklist Checkpoints ({checkpoints.length})</h3>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        await axios.post('/api/admin/checkpoints', newCp);
                        setNewCp({ ...newCp, title: '' });
                        loadAll();
                      }}
                      className="flex gap-2 text-xs"
                    >
                      <select value={newCp.categoryId} onChange={(e) => setNewCp({ ...newCp, categoryId: e.target.value })} className="px-3 py-2 rounded-lg border bg-white">
                        {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                      </select>
                      <input required placeholder="New checkpoint" value={newCp.title} onChange={(e) => setNewCp({ ...newCp, title: e.target.value })} className="flex-1 px-3 py-2 rounded-lg border" />
                      <button type="submit" className="px-4 py-2 rounded-lg bg-orange-500 text-white font-semibold">Add</button>
                    </form>
                    <div className="max-h-80 overflow-y-auto space-y-2 text-xs">
                      {checkpoints.map((cp) => (
                        <div key={cp._id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50">
                          <div><span className="font-semibold text-orange-600">[{cp.categoryName}]</span> {cp.title}</div>
                          <button onClick={async () => { await axios.delete(`/api/admin/checkpoints/${cp._id}`); loadAll(); }} className="text-red-500 p-1"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {manageSubTab === 'team' && (
                <div className="grid lg:grid-cols-12 gap-6">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      try {
                        await axios.post('/api/admin/inspectors', {
                          ...newUser,
                          assignedLocations: newUser.assignedLocations.split(',').map((s) => s.trim()).filter(Boolean),
                        });
                        setNewUser({ name: '', email: '', phone: '', password: '', roleName: 'Inspector', specialty: '', assignedLocations: '' });
                        showToast('Account created');
                        loadAll();
                      } catch (err) {
                        showToast(err.response?.data?.message || 'Failed');
                      }
                    }}
                    className="lg:col-span-4 bg-white rounded-2xl border p-5 space-y-3 h-fit"
                  >
                    <h3 className="font-display font-bold text-slate-900">Create Inspector / Admin</h3>
                    <input required placeholder="Full Name" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-sm" />
                    <input required type="email" placeholder="Email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-sm" />
                    <input required type="password" placeholder="Password" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-sm" />
                    <select value={newUser.roleName} onChange={(e) => setNewUser({ ...newUser, roleName: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-sm bg-white">
                      <option value="Inspector">Inspector</option>
                      <option value="Admin">Admin</option>
                    </select>
                    <input placeholder="Cities (comma-separated)" value={newUser.assignedLocations} onChange={(e) => setNewUser({ ...newUser, assignedLocations: e.target.value })} className="w-full px-3 py-2 rounded-xl border text-sm" />
                    <button type="submit" className="w-full py-2.5 rounded-xl bg-orange-500 text-white text-sm font-semibold">Create</button>
                  </form>

                  <div className="lg:col-span-8 bg-white rounded-2xl border overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 border-b text-slate-500 uppercase">
                        <tr><th className="p-3.5">User</th><th className="p-3.5">Role</th><th className="p-3.5">Status</th></tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {users.map((u) => (
                          <tr key={u._id}>
                            <td className="p-3.5"><div className="font-semibold">{u.name}</div><div className="text-slate-500">{u.email}</div></td>
                            <td className="p-3.5 font-semibold">{u.roleName}</td>
                            <td className="p-3.5">
                              <button
                                onClick={async () => { await axios.patch(`/api/admin/users/${u._id}`, { isActive: !u.isActive }); loadAll(); }}
                                className={`px-3 py-1 rounded-full font-semibold ${u.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}
                              >
                                {u.isActive ? 'Active' : 'Inactive'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {manageSubTab === 'finance' && (
                <div className="grid lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-2xl border p-5 space-y-3">
                    <div className="flex justify-between"><h3 className="font-bold">Payments</h3><span className="font-bold text-emerald-700">₹{totalRevenue}</span></div>
                    <div className="space-y-2 text-xs max-h-80 overflow-y-auto">
                      {payments.map((p) => (
                        <div key={p._id} className="flex justify-between p-3 rounded-xl bg-slate-50">
                          <div><strong>{p.invoiceNumber}</strong> • {p.bookingId}<div className="text-slate-500">₹{p.amount} ({p.status})</div></div>
                          {p.status === 'Paid' && (
                            <button onClick={async () => { await axios.patch(`/api/payments/${p.transactionId}/refund`, { reason: 'Admin refund' }); loadAll(); }} className="text-red-600 font-semibold">Refund</button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-white rounded-2xl border p-5 space-y-3">
                    <h3 className="font-bold">Support Tickets ({tickets.length})</h3>
                    <div className="space-y-2 text-xs max-h-80 overflow-y-auto">
                      {tickets.map((t) => (
                        <div key={t._id} className="p-3 rounded-xl border space-y-1.5">
                          <div className="flex justify-between font-bold"><span>{t.ticketId} — {t.subject}</span><span className="text-orange-600">{t.status}</span></div>
                          <p className="text-slate-600">{t.message}</p>
                          <button onClick={async () => { await axios.patch(`/api/admin/tickets/${t._id}`, { status: 'Resolved' }); loadAll(); }} className="px-3 py-1 rounded bg-emerald-600 text-white font-semibold">Resolve</button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {previewReport && (
        <ReportViewer report={previewReport.report} company={previewReport.company} onClose={() => setPreviewReport(null)} />
      )}
    </div>
  );
}

export default AdminDashboard;
