import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { ShieldCheck, Search, AlertCircle } from 'lucide-react';

function VerifyReport() {
  const { code } = useParams();
  const [inputCode, setInputCode] = useState(code || '');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const verify = async (targetCode) => {
    if (!targetCode?.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(`/api/reports/verify/${encodeURIComponent(targetCode.trim())}`);
      setData(res.data);
    } catch (err) {
      setData(null);
      setError(err.response?.data?.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (code) verify(code);
  }, [code]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-14">
      <div className="text-center mb-8">
        <p className="text-xs font-bold uppercase tracking-widest text-sky-600 mb-2">Report Authenticity</p>
        <h1 className="font-display text-3xl font-bold text-slate-900">Verify Inspection Report</h1>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); verify(inputCode); }} className="flex gap-3 mb-8">
        <input
          value={inputCode}
          onChange={(e) => setInputCode(e.target.value)}
          placeholder="Enter Verification Code (e.g. VRF-...)"
          className="flex-1 px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm font-mono"
        />
        <button type="submit" disabled={loading} className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-950 text-white text-sm font-semibold">
          <Search className="w-4 h-4" /> Verify
        </button>
      </form>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      {data && (
        <div className="bg-white rounded-3xl border border-emerald-200 shadow-sm p-8">
          <div className="flex items-center gap-3 text-emerald-700 mb-6">
            <ShieldCheck className="w-8 h-8" />
            <div>
              <h2 className="font-display text-xl font-bold">Authentic {data.brandName} Report</h2>
              <p className="text-xs text-slate-500">Verification Code: {data.verificationCode} • Report ID: {data.reportId}</p>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div className="p-3 rounded-xl bg-slate-50">
              <span className="text-xs text-slate-500 block">Vehicle</span>
              <strong>{data.vehicle?.brand} {data.vehicle?.model} ({data.vehicle?.year || ''})</strong>
            </div>
            <div className="p-3 rounded-xl bg-slate-50">
              <span className="text-xs text-slate-500 block">Overall Condition</span>
              <strong>{data.overallCondition} ({data.overallScore}/100)</strong>
            </div>
            <div className="p-3 rounded-xl bg-slate-50">
              <span className="text-xs text-slate-500 block">Inspector / Approved By</span>
              <strong>{data.inspectorName} / {data.approvedBy}</strong>
            </div>
            <div className="p-3 rounded-xl bg-slate-50">
              <span className="text-xs text-slate-500 block">Package & Location</span>
              <strong>{data.package} • {data.location}</strong>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default VerifyReport;
