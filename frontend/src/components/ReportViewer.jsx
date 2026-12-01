import React from 'react';
import { Printer, X, ShieldCheck, QrCode, Sparkles } from 'lucide-react';

/**
 * Branded Inspection Report Modal / Printable PDF Sheet.
 * Uses clean @media print rules so clicking Download / Print PDF generates a clean PDF document.
 */
function ReportViewer({ report, company, onClose }) {
  if (!report) return null;
  const booking = report.booking || {};
  const defects = (report.results || []).filter((r) => r.status === 'Minor Issue' || r.status === 'Major Issue');
  const verifyUrl = `${window.location.origin}/verify/${report.verificationCode}`;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm overflow-y-auto p-4 sm:p-6">
      <div className="max-w-4xl mx-auto bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden print-container">
        <div className="no-print bg-slate-950 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-orange-400" />
            <span className="font-semibold text-sm">Official Inspection Report — {report.reportId}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold"
            >
              <Printer className="w-4 h-4" /> Print / Save as PDF
            </button>
            <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-10 space-y-8 text-slate-900">
          {/* Header */}
          <div className="flex flex-wrap justify-between gap-6 border-b border-slate-200 pb-6">
            <div className="flex items-start gap-4">
              <img src="/logo.jpg" alt="PDI 360 points" className="h-14 w-auto object-contain rounded-xl bg-black p-1.5 shrink-0" />
              <div>
                <h1 className="font-display text-2xl font-extrabold text-slate-900">
                  {company?.brandName || 'PDI 360 points'} — Vehicle Inspection Report
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Registered Business: <strong>PDI 360 Points</strong> • GSTIN: <strong className="font-mono">07GVXPK4095P1Z9</strong>
                </p>
                <p className="text-xs text-slate-500">
                  Report ID: <strong>{report.reportId}</strong> • Booking ID: <strong>{report.bookingId}</strong>
                </p>
                <p className="text-xs text-slate-500">
                  Status: <strong>{report.status}</strong> • Approved: {report.approvedAt ? new Date(report.approvedAt).toLocaleString() : 'Pending'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-3xl font-extrabold text-orange-600">{report.overallScore}/100</div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-700">{report.overallCondition}</div>
              </div>
              <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-center">
                <QrCode className="w-10 h-10 text-slate-900 mx-auto" />
                <div className="font-mono text-[10px] mt-1">{report.verificationCode}</div>
              </div>
            </div>
          </div>

          {/* Vehicle & Customer Details */}
          <div className="grid sm:grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <div>
              <p className="text-slate-500 font-semibold uppercase mb-1">Vehicle Details</p>
              <p><strong>{booking.vehicle?.brand} {booking.vehicle?.model} {booking.vehicle?.variant}</strong> ({booking.vehicle?.year})</p>
              <p>Fuel: {booking.vehicle?.fuelType} | Trans: {booking.vehicle?.transmission}</p>
              <p>Reg: {booking.vehicle?.registrationNumber || 'N/A'} | VIN: {booking.vehicle?.vin || 'N/A'}</p>
            </div>
            <div>
              <p className="text-slate-500 font-semibold uppercase mb-1">Inspection & Customer</p>
              <p>Customer: <strong>{booking.customer?.name}</strong> ({booking.customer?.phone})</p>
              <p>Location: {booking.location} ({booking.dealerInfo || 'Direct'})</p>
              <p>Inspector: {report.inspector?.name || 'Assigned Engineer'} | Verification URL: <span className="text-sky-700 break-all">{verifyUrl}</span></p>
            </div>
          </div>

          {/* Category Scores */}
          <div>
            <h2 className="font-display font-bold text-base mb-3">Category-wise Scores</h2>
            <div className="grid sm:grid-cols-3 gap-3">
              {(report.categoryScores || []).map((cs) => (
                <div key={cs.categoryName} className="p-3 rounded-xl border border-slate-200 text-xs">
                  <div className="flex justify-between font-semibold mb-1">
                    <span>{cs.categoryName}</span>
                    <span>{cs.score}%</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Pass: {cs.passCount} • Minor: {cs.minorCount} • Major: {cs.majorCount}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Defects Highlight */}
          <div>
            <h2 className="font-display font-bold text-base mb-3">Recorded Defects & Observations ({defects.length})</h2>
            {defects.length === 0 ? (
              <p className="text-sm text-emerald-700 bg-emerald-50 p-3 rounded-xl">No defects recorded across evaluated checkpoints.</p>
            ) : (
              <div className="space-y-2">
                {defects.map((d, i) => (
                  <div key={i} className="p-3 rounded-xl border border-slate-200 text-xs flex justify-between gap-4">
                    <div>
                      <span className="font-bold">{d.categoryName} — {d.title}</span>
                      {d.remarks && <p className="text-slate-600 mt-1">{d.remarks}</p>}
                    </div>
                    <span className={`px-2 py-0.5 rounded-full font-semibold h-fit ${d.status === 'Major Issue' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                      }`}>
                      {d.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Inspector & AI-Assisted Summaries */}
          {report.inspectorSummary && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm">
              <h3 className="font-bold text-xs uppercase text-slate-500 mb-1">Inspector Observations</h3>
              <p className="text-slate-800 whitespace-pre-line">{report.inspectorSummary}</p>
            </div>
          )}

          {report.aiSummary?.text && (
            <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 text-sm">
              <div className="flex items-center gap-1.5 text-sky-800 font-bold text-xs uppercase mb-1">
                <Sparkles className="w-3.5 h-3.5" /> AI-Assisted Summary (Reviewed by Human Staff)
              </div>
              <p className="text-slate-800 whitespace-pre-line text-xs leading-relaxed">{report.aiSummary.text}</p>
            </div>
          )}

          {/* Full Checkpoint Table */}
          <div>
            <h2 className="font-display font-bold text-base mb-3">Full Checkpoint Log</h2>
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 text-slate-600">
                  <tr>
                    <th className="p-2.5">Category</th>
                    <th className="p-2.5">Checkpoint</th>
                    <th className="p-2.5">Result</th>
                    <th className="p-2.5">Remarks & Evidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(report.results || []).map((r, i) => (
                    <tr key={i}>
                      <td className="p-2.5 font-medium">{r.categoryName}</td>
                      <td className="p-2.5">{r.title}</td>
                      <td className="p-2.5 font-semibold">{r.status}</td>
                      <td className="p-2.5 text-slate-600">
                        {r.remarks || '—'}
                        {r.photos?.length > 0 && (
                          <div className="flex gap-1.5 mt-1">
                            {r.photos.map((src, pIdx) => (
                              <img key={pIdx} src={src} alt="Evidence" className="w-10 h-10 object-cover rounded border" />
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 border-t border-slate-200 pt-4">
            {company?.reportDisclaimer || 'Inspection observations reflect vehicle condition at the time and place of physical inspection.'}
          </p>
        </div>
      </div>
    </div>
  );
}

export default ReportViewer;
