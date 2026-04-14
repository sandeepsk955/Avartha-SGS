// Login.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LogIn, Mail, Lock, AlertCircle, Shield, Sparkles, Zap, Eye, EyeOff, Quote } from 'lucide-react';
import { authAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

// 🧡 Agile Manifesto values
const AGILE_VALUES = [
  'Individuals & Interactions over Process and Tools',
  'Working software over comprehensive documentation',
  'Customer collaboration over contract negotiations',
  'Responding to the change other than following the entire plan',
];

// ✨ Flying quote(s) — you can add more later
const FLYING_QUOTES = [
  'The empirical process uses facts, previous experience, and evidence for implementing any feature for the product.',
];

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [rateLimitMessage, setRateLimitMessage] = useState(''); // 🆕 Rate limit warning

  const { setUser } = useAuth();
  const navigate = useNavigate();

  // 🔁 Simple hook ready for multiple flying quotes
  useEffect(() => {
    if (FLYING_QUOTES.length <= 1) return;
    const interval = setInterval(() => {
      setQuoteIndex((prev) => (prev + 1) % FLYING_QUOTES.length);
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  // Login.jsx - Update the error handling section

  // const handleSubmit = async (e) => {
  //   e.preventDefault();
  //   setError('');
  //   setLoading(true);

  //   try {
  //     const response = await authAPI.login(email, password);
  //     const data = response.data;

  //     localStorage.setItem('token', data.access_token);
  //     localStorage.setItem('user', JSON.stringify(data));
  //     setUser(data);

  //     if (data.role === 'client') {
  //       navigate('/client-dashboard');
  //       return;
  //     }
  //     navigate('/dashboard');
  //   } catch (err) {
  //     console.error(err);

  //     // 🆕 Enhanced error handling for security features
  //     let message = 'Invalid email or password.';

  //     if (err.response?.data?.detail) {
  //       const detail = err.response.data.detail;

  //       // Handle different error types
  //       if (typeof detail === 'string') {
  //         message = detail;
  //       } else if (detail.message) {
  //         message = detail.message;
  //       }
  //     }

  //     // 🆕 Handle rate limiting
  //     if (err.response?.status === 429) {
  //       message = 'Too many login attempts. Please try again in a few minutes.';
  //     }

  //     setError(message);
  //     setLoading(false);
  //   }
  // };

  // Login.jsx

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await authAPI.login(email, password);
      const data = response.data;

      localStorage.setItem('token', data.access_token);
      localStorage.setItem('user', JSON.stringify(data));
      setUser(data);

      if (data.role === 'client') {
        navigate('/client-dashboard');
        return;
      }
      navigate('/dashboard');
    } catch (err) {
      console.error(err);

      let message = 'Invalid email or password.';

      // 🆕 Handle different error types
      if (err.response?.status === 403) {
        const detail = err.response.data.detail;
        message = detail.message || 'Account is locked. Please try again later.';
      } else if (err.response?.status === 429) {
        message = 'Too many login attempts. Please wait a minute and try again.';
      } else if (err.response?.data?.detail) {
        const detail = err.response.data.detail;

        if (typeof detail === 'string') {
          message = detail;
        } else if (detail.message) {
          message = detail.message;
          // Show remaining attempts if available
          if (detail.remaining !== undefined) {
            message += ` (${detail.remaining} attempts remaining)`;
          }
        }
      }

      setError(message);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-gray-50 to-slate-100 flex">
      {/* 🔥 Left panel - Red Theme */}
      <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-[#FF3C1F] via-red-600 to-orange-600 text-white flex-col justify-between p-10 relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-20 -right-20 h-60 w-60 rounded-full bg-white/10 blur-3xl"></div>
        <div className="absolute bottom-20 left-10 h-40 w-40 rounded-full bg-orange-500/20 blur-2xl"></div>

        <div className="relative z-10">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-2xl">
              <Zap className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-black text-white">Avarta</h2>
              <p className="text-xs text-white/70 font-semibold uppercase tracking-wider">
                Agile Management Hub
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2 text-sm mb-6 shadow-lg">
            <Shield className="h-4 w-4" />
            <span className="font-semibold">Secure Project Management</span>
          </div>

          <h1 className="text-5xl font-black leading-tight mb-4">
            Welcome back to
            <br />
            <span className="text-white/90">Avarta</span>
          </h1>

          <p className="text-lg text-white/80 max-w-lg leading-relaxed mb-6">
            Track projects, manage sprints, and collaborate with your team — all in one powerful platform
            built on agile principles.
          </p>

          {/* 🧡 Agile Manifesto section */}
          <div className="mt-6">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-white/70 mb-3">
              Agile Manifesto
            </p>
            <div className="space-y-3">
              {AGILE_VALUES.map((item, index) => (
                <div key={index} className="flex items-start gap-3 text-white/90">
                  <div className="mt-1 h-2 w-2 rounded-full bg-white"></div>
                  <span className="text-sm font-medium leading-relaxed">{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ✨ Flying quote */}
          <div className="mt-8">
            <div
              className="
                relative inline-flex items-start gap-3
                bg-white/10 backdrop-blur-sm rounded-2xl
                px-5 py-4 shadow-xl border border-white/10
                transition-all duration-500 ease-out
                animate-pulse hover:animate-none hover:-translate-y-1 hover:shadow-2xl
              "
            >
              <div className="mt-1">
                <Quote className="h-5 w-5 text-orange-100 opacity-80" />
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-orange-100/70 mb-1">
                  Flying Quote
                </p>
                <p className="text-sm text-white/95 leading-relaxed">
                  {FLYING_QUOTES[quoteIndex]}
                </p>
              </div>

              {/* Subtle glow "trail" */}
              <span className="absolute -right-6 -top-6 h-12 w-12 rounded-full bg-white/10 blur-2xl opacity-60"></span>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-sm text-white/70 flex items-center gap-2">
          <Sparkles className="h-4 w-4" />
          <span>Tip: Ready to build something great? Sign in to continue your journey.</span>
        </div>
      </div>

      {/* 🔥 Right panel - Updated Form */}
      <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-12">
        <div className="w-full max-w-md space-y-8">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-3 mb-6">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#FF3C1F] to-red-600 flex items-center justify-center text-white shadow-lg">
              <Zap className="h-6 w-6" />
            </div>
            <div>
              <p className="text-lg font-black text-slate-900">Avarta</p>
              <p className="text-xs text-slate-500 font-semibold">Sign in to continue</p>
            </div>
          </div>

          <div>
            <h2 className="text-4xl font-black tracking-tight text-slate-900">
              Sign in
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Enter your credentials to access your dashboard.
            </p>
          </div>

          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            {/* Email */}
            <div className="space-y-2">
              <label htmlFor="email" className="block text-sm font-bold text-slate-700">
                Email address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-10 pr-4 py-3 border-2 border-slate-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] bg-white text-sm font-medium transition-all"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-2">
              <label htmlFor="password" className="block text-sm font-bold text-slate-700">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-12 py-3 border-2 border-slate-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] bg-white text-sm font-medium transition-all"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {/* 🆕 Rate Limit Warning */}
            {rateLimitMessage && (
              <div className="rounded-xl bg-amber-50 border-2 border-amber-200 px-4 py-3 flex gap-3">
                <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-amber-700 font-medium">{rateLimitMessage}</p>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="rounded-xl bg-rose-50 border-2 border-rose-200 px-4 py-3 flex gap-3">
                <AlertCircle className="h-5 w-5 text-rose-600 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-rose-700 font-medium">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF3C1F] to-red-600 text-white py-3 text-sm font-bold shadow-lg shadow-red-500/30 hover:shadow-xl hover:shadow-red-500/40 hover:from-[#E63516] hover:to-red-700 focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition-all"
            >
              <LogIn className="h-5 w-5" />
              {loading ? 'Signing in...' : 'Sign in'}
            </button>

            {/* <p className="text-center text-sm text-slate-600">
              Don't have an account?{' '}
              <Link
                to="/register"
                className="text-[#FF3C1F] font-bold hover:text-red-700 hover:underline transition-colors"
              >
                Create account
              </Link>
            </p> */}

            {/* 🆕 Demo Account Buttons
            <div className="pt-6 border-t border-slate-200">
              <p className="text-xs text-slate-500 text-center mb-3 font-semibold">
                Quick Demo Access
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo('admin')}
                  className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Admin
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('developer')}
                  className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Developer
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('tester')}
                  className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Tester
                </button>
              </div>
            </div> */}
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;