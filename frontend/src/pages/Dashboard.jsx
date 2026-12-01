import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import {
  Calendar, FileCheck2, CreditCard, Bell, User, Plus,
  CheckCircle2, Clock, XCircle, Printer, MessageSquare, MessageCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ReportViewer from '../components/ReportViewer';
import { buildBookingWhatsAppLink } from '../utils/whatsapp';

function Dashboard() {
  const { user, config, refreshUser } = useAuth();
  const [tab, setTab] = useState('bookings');
  const [bookings, setBookings] = useState([]);
  const [reports, setReports] = useState([]);
  const [payments, setPayments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeReport, setActiveReport] = useState(null);
  const [activeCompany, setActiveCompany] = useState(null);

  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('10:00 AM - 12:00 PM');

  const [ticketForm, setTicketForm] = useState({ subject: '', bookingId: '', message: '' });
  const [profileForm, setProfileForm] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadPortalData = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, rRes, pRes, nRes, tRes] = await Promise.all([
        axios.get('/api/bookings/me'),
        axios.get('/api/reports/me'),
        axios.get('/api/payments/me'),
        axios.get('/api/portal/notifications'),
        axios.get('/api/portal/tickets'),
      ]);
      setBookings(bRes.data.bookings || []);
      setReports(rRes.data.reports || []);
      setPayments(pRes.data.payments || []);
      setNotifications(nRes.data.notifications || []);
      setTickets(tRes.data.tickets || []);
    } catch (_) {
      // handled per state
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPortalData();
  }, [loadPortalData]);

  useEffect(() => {
    if (user) setProfileForm({ name: user.name || '', phone: user.phone || '' });
  }, [user]);

  const handlePayNow = async (bookingId) => {
    try {
      await axios.post('/api/payments/checkout', { bookingId, gateway: 'UPI/Card' });
      showToast(`Payment confirmed for ${bookingId}`);
      loadPortalData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Payment error');
    }
  };

  const handleCancelBooking = async (bookingId) => {
    try {
      await axios.patch(`/api/bookings/${bookingId}/cancel`, { reason: 'Cancelled by customer' });
      showToast(`Booking ${bookingId} cancelled`);
      loadPortalData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to cancel booking');
    }
  };

  const handleReschedule = async (e) => {
    e.preventDefault();
    if (!rescheduleTarget || !newDate) return;
    try {
      await axios.patch(`/api/bookings/${rescheduleTarget}/reschedule`, {
        preferredDate: newDate,
        preferredTime: newTime,
      });
      setRescheduleTarget(null);
      showToast('Booking rescheduled successfully');
      loadPortalData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Reschedule failed');
    }
  };

  const openReport = async (reportId) => {
    try {
      const res = await axios.get(`/api/reports/${reportId}`);
      setActiveReport(res.data.report);
      setActiveCompany(res.data.company);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not load report');
    }
  };

  const createTicket = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/portal/tickets', ticketForm);
      setTicketForm({ subject: '', bookingId: '', message: '' });
      showToast('Support ticket submitted');
      loadPortalData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to create ticket');
    }
  };

  const updateProfile = async (e) => {
    e.preventDefault();
    try {
      await axios.patch('/api/auth/profile', profileForm);
      await refreshUser();
      showToast('Profile updated');
    } catch (err) {
      showToast(err.response?.data?.message || 'Profile update failed');
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="bg-slate-50 min-h-screen pb-16">
      <div className="bg-slate-950 text-white py-10 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-orange-400">Customer Portal</p>
            <h1 className="font-display text-3xl font-bold mt-1">Welcome, {user?.name}</h1>
            <p className="text-slate-400 text-sm">{user?.email}</p>
          </div>
          <Link to="/book" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold">
            <Plus className="w-4 h-4" /> Book New Inspection
          </Link>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 -mt-5">
        {toast && (
          <div className="mb-4 p-3.5 rounded-xl bg-slate-900 text-white text-sm shadow-lg flex items-center justify-between">
            <span>{toast}</span>
            <button onClick={() => setToast('')} className="text-slate-400 text-xs">Dismiss</button>
          </div>
        )}

        {/* Stats Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            ['My Bookings', bookings.length, Calendar, 'text-orange-600 bg-orange-50'],
            ['Approved Reports', reports.length, FileCheck2, 'text-emerald-600 bg-emerald-50'],
            ['Payments Made', payments.filter((p) => p.status === 'Paid').length, CreditCard, 'text-sky-600 bg-sky-50'],
            ['Unread Alerts', unreadCount, Bell, 'text-amber-600 bg-amber-50'],
          ].map(([label, val, Icon, cls]) => (
            <div key={label} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center gap-4">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${cls}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <div className="text-2xl font-extrabold text-slate-900">{val}</div>
                <div className="text-xs text-slate-500">{label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {[
            ['bookings', 'My Bookings', Calendar],
            ['reports', 'Approved Reports', FileCheck2],
            ['payments', 'Payments & Invoices', CreditCard],
            ['support', `Support & Alerts (${unreadCount})`, MessageSquare],
            ['profile', 'Profile', User],
          ].map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                tab === key
                  ? 'bg-slate-950 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" /> {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-500">Loading your records...</div>
        ) : (
          <>
            {/* TAB: BOOKINGS */}
            {tab === 'bookings' && (
              <div className="space-y-4">
                {bookings.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                    <p className="text-slate-600 mb-4">You have no bookings yet.</p>
                    <Link to="/book" className="px-5 py-2.5 rounded-xl bg-orange-500 text-white text-sm font-semibold">
                      Schedule Your First Inspection
                    </Link>
                  </div>
                ) : (
                  bookings.map((b) => (
                    <div key={b._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="font-mono text-xs font-bold text-slate-500">{b.bookingId}</span>
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-50 text-orange-700 border border-orange-200">
                            {b.status}
                          </span>
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            b.paymentStatus === 'Paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                          }`}>
                            {b.paymentStatus} (₹{b.amount})
                          </span>
                        </div>
                        <h3 className="font-display font-bold text-lg text-slate-900">
                          {b.vehicle?.brand} {b.vehicle?.model} {b.vehicle?.variant} ({b.vehicle?.year})
                        </h3>
                        <p className="text-xs text-slate-600 mt-1">
                          {b.package} • {b.location} • {new Date(b.preferredDate).toLocaleDateString()} ({b.preferredTime})
                          {b.assignedInspector && ` • Inspector: ${b.assignedInspector.name}`}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {b.paymentStatus === 'Unpaid' && b.status !== 'Cancelled' && (
                          <button
                            onClick={() => handlePayNow(b.bookingId)}
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                          >
                            Pay ₹{b.amount}
                          </button>
                        )}
                        <Link
                          to={`/track?id=${b.bookingId}`}
                          className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                        >
                          Track Timeline
                        </Link>
                        <a
                          href={buildBookingWhatsAppLink(config?.settings?.whatsappNumber || config?.settings?.supportPhone, b, config?.settings?.brandName)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                        </a>
                        {!['Completed', 'Cancelled', 'Report Published'].includes(b.status) && (
                          <>
                            <button
                              onClick={() => { setRescheduleTarget(b.bookingId); setNewDate(new Date(b.preferredDate).toISOString().split('T')[0]); }}
                              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <Clock className="w-3.5 h-3.5" /> Reschedule
                            </button>
                            <button
                              onClick={() => handleCancelBooking(b.bookingId)}
                              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Cancel
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}

                {rescheduleTarget && (
                  <form onSubmit={handleReschedule} className="bg-white rounded-2xl border-2 border-orange-400 p-5 shadow-md space-y-3">
                    <h4 className="font-bold text-sm text-slate-900">Reschedule Booking {rescheduleTarget}</h4>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} className="px-3 py-2 border rounded-xl text-sm" required />
                      <select value={newTime} onChange={(e) => setNewTime(e.target.value)} className="px-3 py-2 border rounded-xl text-sm bg-white">
                        <option value="10:00 AM - 12:00 PM">10:00 AM - 12:00 PM</option>
                        <option value="12:30 PM - 02:30 PM">12:30 PM - 02:30 PM</option>
                        <option value="03:00 PM - 05:00 PM">03:00 PM - 05:00 PM</option>
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <button type="submit" className="px-4 py-2 rounded-xl bg-orange-500 text-white text-xs font-semibold">Save Schedule</button>
                      <button type="button" onClick={() => setRescheduleTarget(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs">Cancel</button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* TAB: APPROVED REPORTS */}
            {tab === 'reports' && (
              <div className="space-y-4">
                {reports.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
                    Approved inspection reports will appear here once an inspection is completed and reviewed by Admin.
                  </div>
                ) : (
                  reports.map((r) => (
                    <div key={r._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <span className="font-mono text-xs text-slate-500">{r.reportId} • {r.bookingId}</span>
                        <h3 className="font-display font-bold text-lg text-slate-900">
                          {r.booking?.vehicle?.brand} {r.booking?.vehicle?.model} — {r.overallCondition} ({r.overallScore}/100)
                        </h3>
                        <p className="text-xs text-slate-500">Verification Code: {r.verificationCode} • Status: {r.status}</p>
                      </div>
                      <button
                        onClick={() => openReport(r.reportId)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold"
                      >
                        <Printer className="w-4 h-4 text-orange-400" /> View & Download PDF
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB: PAYMENTS */}
            {tab === 'payments' && (
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
                    <tr>
                      <th className="p-4">Invoice / TXN</th>
                      <th className="p-4">Booking</th>
                      <th className="p-4">Gateway</th>
                      <th className="p-4">Amount</th>
                      <th className="p-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payments.length === 0 ? (
                      <tr><td colSpan={5} className="p-8 text-center text-slate-500">No payment transactions recorded.</td></tr>
                    ) : (
                      payments.map((p) => (
                        <tr key={p._id}>
                          <td className="p-4 font-mono text-xs">
                            <div className="font-bold text-slate-900">{p.invoiceNumber}</div>
                            <div className="text-slate-400">{p.transactionId}</div>
                          </td>
                          <td className="p-4 text-xs">{p.bookingId}</td>
                          <td className="p-4 text-xs">{p.gateway}</td>
                          <td className="p-4 font-bold">₹{p.amount}</td>
                          <td className="p-4">
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              p.status === 'Paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                            }`}>{p.status}</span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB: SUPPORT & NOTIFICATIONS */}
            {tab === 'support' && (
              <div className="grid lg:grid-cols-12 gap-6">
                <div className="lg:col-span-6 space-y-3">
                  <h3 className="font-display font-bold text-slate-900">Notifications</h3>
                  {notifications.length === 0 ? (
                    <div className="bg-white p-6 rounded-2xl border text-sm text-slate-500">No notifications yet.</div>
                  ) : (
                    notifications.map((n) => (
                      <div key={n._id} className={`p-4 rounded-2xl border text-sm ${n.isRead ? 'bg-white border-slate-200' : 'bg-sky-50 border-sky-200'}`}>
                        <div className="flex justify-between items-start gap-2">
                          <strong className="text-slate-900">{n.title}</strong>
                          {!n.isRead && (
                            <button
                              onClick={async () => { await axios.patch(`/api/portal/notifications/${n._id}/read`); loadPortalData(); }}
                              className="text-xs text-sky-700 font-semibold"
                            >
                              Mark read
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>

                <div className="lg:col-span-6 space-y-4">
                  <form onSubmit={createTicket} className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
                    <h3 className="font-display font-bold text-slate-900">New Support Request</h3>
                    <input
                      required
                      placeholder="Subject"
                      value={ticketForm.subject}
                      onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border text-sm"
                    />
                    <input
                      placeholder="Booking ID (optional)"
                      value={ticketForm.bookingId}
                      onChange={(e) => setTicketForm({ ...ticketForm, bookingId: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border text-sm"
                    />
                    <textarea
                      required
                      rows={3}
                      placeholder="Describe your issue..."
                      value={ticketForm.message}
                      onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border text-sm"
                    />
                    <button type="submit" className="px-5 py-2.5 rounded-xl bg-slate-950 text-white text-xs font-semibold">
                      Create Ticket
                    </button>
                  </form>

                  <div className="space-y-2">
                    {tickets.map((t) => (
                      <div key={t._id} className="bg-white p-4 rounded-2xl border border-slate-200 text-xs">
                        <div className="flex justify-between font-bold text-slate-900">
                          <span>{t.ticketId} — {t.subject}</span>
                          <span className="text-orange-600">{t.status}</span>
                        </div>
                        <p className="text-slate-600 mt-1">{t.message}</p>
                        {t.adminReply && <p className="mt-2 p-2 rounded bg-emerald-50 text-emerald-800">Admin Reply: {t.adminReply}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: PROFILE */}
            {tab === 'profile' && (
              <form onSubmit={updateProfile} className="max-w-lg bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
                <h3 className="font-display font-bold text-slate-900">Account Profile</h3>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
                  <input value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
                  <input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border text-sm" />
                </div>
                <button type="submit" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-500 text-white text-sm font-semibold">
                  <CheckCircle2 className="w-4 h-4" /> Save Changes
                </button>
              </form>
            )}
          </>
        )}
      </div>

      {activeReport && (
        <ReportViewer report={activeReport} company={activeCompany} onClose={() => setActiveReport(null)} />
      )}
    </div>
  );
}

export default Dashboard;
