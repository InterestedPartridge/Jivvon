import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Mail, Lock, User, Phone, Calendar, Loader2, ArrowRight } from 'lucide-react';

// JIVVON Logo Component (Medical Droplet with Cross) - Icon only
const JivvonLogoIcon = () => (
  <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
    <path
      d="M50,5 C50,5 85,25 85,60 C85,85 70,95 50,95 C50,95 50,50 50,5 C30,35 15,60 15,75 C15,85 25,95 50,95"
      fill="currentColor"
    />
    <rect fill="white" height="16" rx="1" width="5" x="47.5" y="47" />
    <rect fill="white" height="5" rx="1" width="16" x="42" y="52.5" />
  </svg>
);

// JIVVON Full Horizontal Logo with text and slogan
const JivvonLogo = () => (
  <svg viewBox="0 0 500 140" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
    {/* Droplet with Medical Cross */}
    <g transform="translate(20, 20)">
      <path
        d="M50,5 C50,5 85,25 85,60 C85,85 70,95 50,95 C50,95 50,50 50,5 C30,35 15,60 15,75 C15,85 25,95 50,95"
        fill="currentColor"
      />
      <rect fill="white" height="16" rx="1" width="5" x="47.5" y="47" />
      <rect fill="white" height="5" rx="1" width="16" x="42" y="52.5" />
    </g>
    
    {/* JIVVON Text */}
    <text x="145" y="80" fontFamily="Inter, sans-serif" fontSize="60" fontWeight="700" fill="currentColor" letterSpacing="-1">JIVVON</text>
    
    {/* Precision for Life Slogan */}
    <text x="145" y="108" fontFamily="Inter, sans-serif" fontSize="14" fontWeight="500" fill="currentColor">
      <tspan>P</tspan><tspan dx="4">R</tspan><tspan dx="4">E</tspan><tspan dx="4">C</tspan><tspan dx="4">I</tspan><tspan dx="4">S</tspan><tspan dx="4">I</tspan><tspan dx="4">O</tspan><tspan dx="4">N</tspan><tspan dx="12">F</tspan><tspan dx="4">O</tspan><tspan dx="4">R</tspan><tspan dx="12">L</tspan><tspan dx="4">I</tspan><tspan dx="4">F</tspan><tspan dx="4">E</tspan>
    </text>
  </svg>
);

export default function Register() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    phone: '',
    dateOfBirth: '',
    gender: '',
  });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await register(formData);
      toast.success('Account created successfully!');
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-white to-[#1133a2]/10 flex">
      {/* Left side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-cyan-600 to-[#1133a2] p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-72 h-72 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-cyan-300 rounded-full blur-3xl" />
        </div>
        
        <div className="relative">
          <div className="h-12 text-white">
            <JivvonLogo />
          </div>
        </div>

        <div className="relative space-y-6">
          <h1 className="text-4xl lg:text-5xl font-bold text-white leading-tight">
            Start Your<br />Health Journey
          </h1>
          <p className="text-cyan-100 text-lg max-w-md">
            Join thousands of users who trust JIVVON to manage their health and medications effectively.
          </p>
          <div className="space-y-3 pt-4">
            <div className="flex items-center gap-3 text-white">
              <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center">✓</div>
              <span>Smart medication reminders</span>
            </div>
            <div className="flex items-center gap-3 text-white">
              <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center">✓</div>
              <span>Family health management</span>
            </div>
            <div className="flex items-center gap-3 text-white">
              <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center">✓</div>
              <span>Prescription tracking</span>
            </div>
          </div>
        </div>

        <div className="relative text-cyan-200 text-sm">
          © 2026 JIVVON. All rights reserved.
        </div>
      </div>

      {/* Right side - Register form */}
      <div className="flex-1 flex items-center justify-center p-8 overflow-y-auto">
        <div className="w-full max-w-md py-8">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center justify-center mb-8">
            <div className="h-12 text-[#1133a2]">
              <JivvonLogo />
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 p-8">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-slate-800">Create account</h2>
              <p className="text-slate-500 mt-2">Fill in your details to get started</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    className="w-full pl-12 pr-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                    placeholder="John Doe"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full pl-12 pr-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    className="w-full pl-12 pr-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                    placeholder="••••••••"
                    required
                    minLength={6}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    className="w-full pl-12 pr-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                    placeholder="+1 (555) 123-4567"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Date of Birth
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="date"
                      name="dateOfBirth"
                      value={formData.dateOfBirth}
                      onChange={handleChange}
                      className="w-full pl-12 pr-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Gender
                  </label>
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all bg-white"
                  >
                    <option value="">Select</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-cyan-500 to-cyan-600 text-white py-3 rounded-xl font-semibold hover:from-cyan-600 hover:to-cyan-700 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-6"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    Create account
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-slate-500">
                Already have an account?{' '}
                <Link to="/login" className="text-cyan-600 hover:text-cyan-700 font-semibold">
                  Sign in
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
