import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { loginSchema } from '../utils/validationSchemas';
import { useAuth } from '../context/AuthContext';

function Login({ adminOnly = false }) {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data) => {
    setServerError('');
    try {
      const user = await login({ ...data, portal: adminOnly ? 'admin' : 'client' });
      if (adminOnly && user.role !== 'Admin') {
        await logout();
        setServerError('Access denied: only Administrator accounts may enter the Admin Panel.');
        return;
      }
      if (user.role === 'Admin') navigate('/admin');
      else if (user.role === 'Inspector') navigate('/inspector');
      else navigate('/dashboard');
    } catch (err) {
      setServerError(err.response?.data?.message || 'Login failed');
    }
  };

  return (
    <div className={`min-h-[85vh] flex items-center justify-center px-4 py-12 ${adminOnly ? 'min-h-screen bg-slate-950' : 'bg-slate-50'}`}>
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-lg p-8">
        <div className="text-center mb-6">
          <img
            src="/logo.jpg"
            alt="PDI 360 points"
            className="h-16 w-auto object-contain rounded-xl bg-black p-1.5 mx-auto mb-4"
          />
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {adminOnly ? 'Admin Panel Login' : 'Portal Sign In'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {adminOnly ? 'Only Authorized Admins can manage Banners, Coupons & Bookings' : 'Customers, Inspectors & Admins'}
          </p>
        </div>

        {serverError && (
          <div className="mb-5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{serverError}</div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-orange-500"
              {...register('email')}
            />
            {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
            <input
              type="password"
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-orange-500"
              {...register('password')}
            />
            {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm disabled:opacity-50"
          >
            {isSubmitting ? 'Signing In...' : adminOnly ? 'Open Admin Panel →' : 'Sign In'}
          </button>
        </form>

        {adminOnly ? (
          <div className="mt-5">
            <Link
              to="/"
              className="w-full py-2 text-xs text-slate-500 hover:text-slate-800 flex items-center justify-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Client Website
            </Link>
          </div>
        ) : (
          <p className="text-center text-xs text-slate-500 mt-5">
            New customer? <Link to="/signup" className="text-orange-600 font-semibold hover:underline">Create an account</Link>
          </p>
        )}
      </div>
    </div>
  );
}

export default Login;
