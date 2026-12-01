import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import axios from 'axios';
import { Search, CheckCircle2, Clock, FileText } from 'lucide-react';

const WORKFLOW_STEPS = [
  'Pending',
  'Confirmed',
  'Inspector Assigned',
  'Inspection In Progress',
  'Inspection Submitted',
  'Under Admin Review',
  'Approved',
  'Report Published',
  'Completed',
];

function TrackBooking() {
  const [searchParams] = useSearchParams();
  const [bookingId, setBookingId] = useState(searchParams.get('id') || '');
  const [tracking, setTracking] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchStatus = async (idToFetch) => {
    if (!idToFetch?.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(`/api/bookings/track/${encodeURIComponent(idToFetch.trim())}`);
      setTracking(res.data.tracking);
    } catch (err) {
      setTracking(null);
      setError(err.response?.data?.message || 'Booking ID not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initial = searchParams.get('id');
    if (initial) fetchStatus(initial);
  }, [searchParams]);

  const currentIdx = tracking ? WORKFLOW_STEPS.indexOf(tracking.status) : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14">
      <div className="text-center mb-8">
        <p className="text-xs font-bold uppercase tracking-widest text-orange-600 mb-2">Live Status</p>
        <h1 className="font-display text-3xl font-bold text-slate-900">Track Your Inspection Booking</h1>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); fetchStatus(bookingId); }}
        className="flex gap-3 max-w-xl mx-auto mb-10"
      >
        <input
          type="text"
          value={bookingId}
          onChange={(e) => setBookingId(e.target.value)}
          placeholder="Enter Booking ID (e.g. BK_...)"
          className="flex-1 px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm font-mono focus:outline-none focus:border-orange-500"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-950 text-white text-sm font-semibold hover:bg-slate-800"
        >
          <Search className="w-4 h-4" /> {loading ? 'Checking...' : 'Track'}
        </button>
      </form>

      {error && <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm text-center mb-6">{error}</div>}

      {tracking && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-6">
            <div>
              <span className="font-mono text-xs text-slate-500">{tracking.bookingId}</span>
              <h2 className="font-display text-2xl font-bold text-slate-900">{tracking.vehicle}</h2>
              <p className="text-sm text-slate-600">{tracking.package} • {tracking.location}</p>
            </div>
            <div className="text-right">
              <span className={`inline-block px-3.5 py-1.5 rounded-full text-xs font-bold ${
                tracking.status === 'Cancelled'
                  ? 'bg-red-100 text-red-700'
                  : 'bg-orange-100 text-orange-700'
              }`}>
                {tracking.status}
              </span>
              <p className="text-xs text-slate-500 mt-1">
                {new Date(tracking.preferredDate).toLocaleDateString()} • {tracking.preferredTime}
              </p>
            </div>
          </div>

          {tracking.status !== 'Cancelled' && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">Workflow Progress</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {WORKFLOW_STEPS.map((step, idx) => {
                  const done = idx <= currentIdx;
                  return (
                    <div
                      key={step}
                      className={`p-3 rounded-xl border text-xs ${
                        done ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-semibold' : 'bg-slate-50 border-slate-200 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        {done ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Clock className="w-3.5 h-3.5" />}
                        <span>Step {idx + 1}</span>
                      </div>
                      {step}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tracking.report && (
            <div className="p-5 rounded-2xl bg-slate-950 text-white flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <FileText className="w-8 h-8 text-orange-400" />
                <div>
                  <h4 className="font-bold text-sm">Report Published ({tracking.report.overallCondition} — {tracking.report.overallScore}/100)</h4>
                  <p className="text-xs text-slate-400">Verification Code: {tracking.report.verificationCode}</p>
                </div>
              </div>
              <Link
                to={`/verify/${tracking.report.verificationCode}`}
                className="px-4 py-2 rounded-xl bg-orange-500 text-white text-xs font-semibold"
              >
                Verify Report Authenticity
              </Link>
            </div>
          )}

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Status Timeline</h3>
            <div className="space-y-2.5">
              {(tracking.statusHistory || []).slice().reverse().map((h, i) => (
                <div key={i} className="flex items-center justify-between text-xs bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-100">
                  <div>
                    <span className="font-semibold text-slate-800">{h.status}</span>
                    {h.note && <span className="text-slate-500 ml-2">— {h.note}</span>}
                  </div>
                  <span className="text-slate-400">{new Date(h.updatedAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TrackBooking;
