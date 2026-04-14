
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { UserPlus, Mail, Lock, User, AlertCircle, Sparkles, Zap, Shield, Eye, EyeOff } from 'lucide-react';
import { authAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'developer',
  });
  const [showPassword, setShowPassword] = useState(false); // 👁️ for password
  const [showConfirm, setShowConfirm] = useState(false);   // 👁️ for confirm password
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register: registerCtx } = useAuth() || {};
  const navigate = useNavigate();

  // const handleChange = (e) => {
  //   setFormData((prev) => ({
  //     ...prev,
  //     [e.target.name]: e.target.value,
  //   }));
  // };

  // const handleSubmit = async (e) => {
  //   e.preventDefault();
  //   setError('');

  //   if (formData.password !== formData.confirmPassword) {
  //     setError('Passwords do not match');
  //     return;
  //   }

  //   if (formData.password.length < 6) {
  //     setError('Password must be at least 6 characters long');
  //     return;
  //   }

  //   setLoading(true);
  //   try {
  //     const { confirmPassword, ...registerData } = formData;
  //     await authAPI.register(registerData);
  //     if (typeof registerCtx === 'function') {
  //       registerCtx(registerData);
  //     }
  //     navigate('/login');
  //   } catch (err) {
  //     console.error('Register error:', err);
  //     const msg = err.response?.data?.detail || 'Registration failed';
  //     setError(msg);
  //   } finally {
  //     setLoading(false);
  //   }
  // };
  // Register.jsx - Update password validation and error handling

  const [passwordRequirements, setPasswordRequirements] = useState({
    minLength: false,
    hasUppercase: false,
    hasLowercase: false,
    hasDigit: false,
    hasSpecial: false,
  });

  // 🆕 Add password validation checker
  const checkPasswordRequirements = (password) => {
    setPasswordRequirements({
      minLength: password.length >= 8,
      hasUppercase: /[A-Z]/.test(password),
      hasLowercase: /[a-z]/.test(password),
      hasDigit: /\d/.test(password),
      hasSpecial: /[!@#$%^&*(),.?":{}|<>]/.test(password),
    });
  };

  // Update handleChange for password field
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // 🆕 Check password requirements as user types
    if (name === 'password') {
      checkPasswordRequirements(value);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validate passwords match
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    // 🆕 Validate password meets all requirements
    const allRequirementsMet = Object.values(passwordRequirements).every(req => req);
    if (!allRequirementsMet) {
      setError('Password does not meet all security requirements');
      return;
    }

    setLoading(true);
    try {
      const { confirmPassword, ...registerData } = formData;
      await authAPI.register(registerData);

      if (typeof registerCtx === 'function') {
        registerCtx(registerData);
      }

      // 🆕 Show success message
      navigate('/login', {
        state: {
          message: 'Account created successfully! Please login.'
        }
      });
    } catch (err) {
      console.error('Register error:', err);

      // 🆕 Enhanced error handling
      let msg = 'Registration failed';

      if (err.response?.data?.detail) {
        const detail = err.response.data.detail;

        if (typeof detail === 'string') {
          msg = detail;
        } else if (detail.message) {
          msg = detail.message;
        } else if (detail.errors && Array.isArray(detail.errors)) {
          msg = detail.errors.join(', ');
        }
      }

      // 🆕 Handle rate limiting
      if (err.response?.status === 429) {
        msg = 'Too many registration attempts. Please try again later.';
      }

      setError(msg);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-gray-50 to-slate-100 flex">
      {/* 🔥 Left panel - Red Theme */}
      <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-[#FF3C1F] via-red-600 to-orange-600 text-white flex-col justify-between p-10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-20 -left-20 h-60 w-60 rounded-full bg-white/10 blur-3xl"></div>
        <div className="absolute top-40 left-20 h-40 w-40 rounded-full bg-orange-500/20 blur-2xl"></div>

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-2xl">
              <Zap className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-black text-white">Avarta</h2>
              <p className="text-xs text-white/70 font-semibold uppercase tracking-wider">Agile Management Hub</p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2 text-sm mb-6 shadow-lg">
            <Sparkles className="h-4 w-4" />
            <span className="font-semibold">Create your account</span>
          </div>

          <h1 className="text-5xl font-black leading-tight mb-6">
            Join the future of
            <br />
            <span className="text-white/90">project management</span>
          </h1>

          <p className="text-lg text-white/80 max-w-lg leading-relaxed">
            Set up your workspace with the right role and jump straight into collaborative task management.
          </p>

          <div className="mt-12 space-y-4">
            <div className="flex items-start gap-3 text-white/90">
              <Shield className="h-5 w-5 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-bold text-sm">Secure & Private</p>
                <p className="text-xs text-white/70">Your data is encrypted and protected</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-white/90">
              <Zap className="h-5 w-5 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-bold text-sm">Lightning Fast</p>
                <p className="text-xs text-white/70">Optimized for speed and performance</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-white/90">
              <Sparkles className="h-5 w-5 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-bold text-sm">Professional Tools</p>
                <p className="text-xs text-white/70">Everything you need to succeed</p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-sm text-white/70">
          Already have an account?{' '}
          <Link to="/login" className="text-white font-bold hover:underline">
            Sign in
          </Link>
        </div>
      </div>

      {/* 🔥 Right panel - Updated Form */}
      <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-12">
        <div className="w-full max-w-md space-y-8">
          <div className="lg:hidden flex items-center gap-3 mb-6">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#FF3C1F] to-red-600 flex items-center justify-center text-white shadow-lg">
              <Zap className="h-6 w-6" />
            </div>
            <div>
              <p className="text-lg font-black text-slate-900">TechOptima</p>
              <p className="text-xs text-slate-500 font-semibold">Create a new account</p>
            </div>
          </div>

          <div>
            <h2 className="text-4xl font-black tracking-tight text-slate-900">
              Create account
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Fill in the details to get started with OptimaZira.
            </p>
          </div>

          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            {/* Name */}
            <div className="space-y-2">
              <label htmlFor="name" className="block text-sm font-bold text-slate-700">
                Full Name
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  className="block w-full pl-10 pr-4 py-3 border-2 border-slate-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] bg-white text-sm font-medium transition-all"
                  placeholder="John Doe"
                />
              </div>
            </div>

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
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className="block w-full pl-10 pr-4 py-3 border-2 border-slate-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] bg-white text-sm font-medium transition-all"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            {/* Role */}
            <div className="space-y-2">
              <label htmlFor="role" className="block text-sm font-bold text-slate-700">
                Choose role
              </label>
              <select
                id="role"
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="block w-full py-3 px-4 border-2 border-slate-200 rounded-xl shadow-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] text-sm font-medium transition-all"
              >
                <option value="developer">💻 Developer</option>
                <option value="tester">🧪 Tester</option>
              </select>
            </div>

            {/* Password field - Add strength indicator */}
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
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className="block w-full pl-10 pr-10 py-3 border-2 border-slate-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-[#FF3C1F] focus:border-[#FF3C1F] bg-white text-sm font-medium transition-all"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>

              {/* 🆕 Password requirements indicator */}
              {formData.password && (
                <div className="mt-2 space-y-1 text-xs">
                  <div className={`flex items-center gap-2 ${passwordRequirements.minLength ? 'text-green-600' : 'text-slate-500'}`}>
                    <span>{passwordRequirements.minLength ? '✓' : '○'}</span>
                    <span>At least 8 characters</span>
                  </div>
                  <div className={`flex items-center gap-2 ${passwordRequirements.hasUppercase ? 'text-green-600' : 'text-slate-500'}`}>
                    <span>{passwordRequirements.hasUppercase ? '✓' : '○'}</span>
                    <span>One uppercase letter</span>
                  </div>
                  <div className={`flex items-center gap-2 ${passwordRequirements.hasLowercase ? 'text-green-600' : 'text-slate-500'}`}>
                    <span>{passwordRequirements.hasLowercase ? '✓' : '○'}</span>
                    <span>One lowercase letter</span>
                  </div>
                  <div className={`flex items-center gap-2 ${passwordRequirements.hasDigit ? 'text-green-600' : 'text-slate-500'}`}>
                    <span>{passwordRequirements.hasDigit ? '✓' : '○'}</span>
                    <span>One number</span>
                  </div>
                  <div className={`flex items-center gap-2 ${passwordRequirements.hasSpecial ? 'text-green-600' : 'text-slate-500'}`}>
                    <span>{passwordRequirements.hasSpecial ? '✓' : '○'}</span>
                    <span>One special character</span>
                  </div>
                </div>
              )}
            </div>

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
              <UserPlus className="h-5 w-5" />
              {loading ? 'Creating account...' : 'Create account'}
            </button>

            <p className="text-center text-sm text-slate-600">
              Already have an account?{' '}
              <Link to="/login" className="text-[#FF3C1F] font-bold hover:text-red-700 hover:underline transition-colors">
                Sign in
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Register;
