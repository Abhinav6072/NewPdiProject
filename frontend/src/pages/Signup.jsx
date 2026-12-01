import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, Link } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { signupSchema } from '../utils/validationSchemas';
import { useAuth } from '../context/AuthContext';

function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(signupSchema),
  });

  const onSubmit = async (data) => {
    setServerError('');
    try {
      await signup(data);
      navigate('/dashboard');
    } catch (err) {
      setServerError(err.response?.data?.message || 'Signup failed');
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12 bg-slate-50">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
        <div className="text-center mb-7">
          <div className="w-12 h-12 rounded-2xl bg-orange-500 text-white flex items-center justify-center mx-auto mb-3">
            <UserPlus className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Create Customer Account</h1>
          <p className="text-sm text-slate-500 mt-1">Track inspections, download PDF reports & invoices</p>
        </div>

        {serverError && (
          <div className="mb-5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{serverError}</div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input {...register('name')} placeholder="Abhinav Singh" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
            <input type="email" {...register('email')} placeholder="you@example.com" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
            <input {...register('phone')} placeholder="+91 9876543210" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
            <input type="password" {...register('password')} placeholder="Min. 6 characters" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>}
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl bg-slate-950 hover:bg-slate-800 text-white font-semibold text-sm disabled:opacity-50"
          >
            {isSubmitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-xs text-slate-500 mt-5">
          Already registered? <Link to="/login" className="text-orange-600 font-semibold hover:underline">Sign In</Link>
        </p>
      </div>
    </div>
  );
}

export default Signup;
