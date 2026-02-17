import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import axios from 'axios';

// JIVVON Full Horizontal Logo - uses the combined SVG file
const JivvonLogo = () => (
  <img src="/jivvon-logo-full.svg" alt="JIVVON - Precision for Life" className="h-16" />
);

const GoogleIcon = () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"></path>
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"></path>
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"></path>
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"></path>
    </svg>
);

const PhoneIcon = () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
    </svg>
);

export default function Welcome() {
    // View states: 'sso' | 'login' | 'signup' | 'phone' | 'phone-verify'
    const [view, setView] = useState('sso');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [fullName, setFullName] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [otp, setOtp] = useState('');
    const [otpSent, setOtpSent] = useState(false);
    const [resendTimer, setResendTimer] = useState(0);
    const { theme, toggleTheme } = useTheme();
    const isDarkMode = theme === 'dark';
    const { login, register } = useAuth();
    const navigate = useNavigate();
    const toast = useToast();

    // Resend OTP timer
    useEffect(() => {
        if (resendTimer > 0) {
            const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
            return () => clearTimeout(timer);
        }
    }, [resendTimer]);

    const handleAuthAction = async (e) => {
        e.preventDefault();
        
        console.log('handleAuthAction called with view:', view);
        console.log('Form data:', { fullName, email, password: '***' });
        
        // Validation
        if (!email || !password) {
            toast.error('Please fill in all required fields');
            return;
        }
        
        if (view === 'signup' && !fullName) {
            toast.error('Please enter your full name');
            return;
        }

        try {
            if (view === 'login') {
                // Login with email/password
                console.log('Attempting login...');
                await login(email, password);
                toast.success('Welcome back!');
                navigate('/dashboard');
            } else if (view === 'signup') {
                // Register new user
                console.log('Attempting registration...');
                const response = await register({ fullName, email, password });
                toast.success('Account created successfully!');
                
                // Check if profile is completed
                const profileCompleted = response?.profileCompleted || false;
                if (profileCompleted) {
                    navigate('/dashboard');
                } else {
                    navigate('/profile/complete');
                }
            } else {
                console.error('Unexpected view state:', view);
                toast.error('Something went wrong. Please refresh and try again.');
            }
        } catch (error) {
            console.error('Auth error:', error);
            console.error('Error response:', error.response?.data);
            const errorMessage = error.response?.data?.message || 
                                 error.message || 
                                 (view === 'login' ? 'Login failed. Please check your credentials.' : 'Registration failed. Please try again.');
            toast.error(errorMessage);
        }
    };

    const handleGoogleLogin = async () => {
        // Redirect to backend OAuth2 endpoint
        window.location.href = 'http://localhost:8080/oauth2/authorization/google';
    };

    const handlePhoneLogin = async (e) => {
        e.preventDefault();
        
        // Basic E.164 validation
        if (!phoneNumber.startsWith('+') || phoneNumber.length < 10) {
            toast.error('Please enter a valid phone number with country code (e.g., +1234567890)');
            return;
        }

        try {
            await axios.post('http://localhost:8080/auth/phone/send-otp', { phoneNumber });
            toast.success('OTP sent to your phone number!');
            setOtpSent(true);
            setView('phone-verify');
            setResendTimer(300); // 5 minutes
        } catch (error) {
            console.error('Phone login error:', error);
            const errorMessage = error.response?.data?.message || 'Failed to send OTP. Please try again.';
            toast.error(errorMessage);
        }
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        
        if (!otp || otp.length !== 6) {
            toast.error('Please enter a valid 6-digit OTP');
            return;
        }

        try {
            const response = await axios.post('http://localhost:8080/auth/phone/verify-otp', {
                phoneNumber,
                otp,
                fullName: fullName || null
            });

            const { accessToken, email: userEmail, phoneNumber: userPhone, fullName: userName, profileCompleted } = response.data;
            
            // Store token and user info in localStorage
            localStorage.setItem('token', accessToken);
            localStorage.setItem('user', JSON.stringify({
                email: userEmail,
                phoneNumber: userPhone,
                fullName: userName
            }));

            toast.success('Login successful!');
            
            // Redirect based on profile completion
            if (profileCompleted) {
                window.location.href = '/dashboard';
            } else {
                window.location.href = '/profile/complete';
            }
        } catch (error) {
            console.error('OTP verification error:', error);
            const errorMessage = error.response?.data?.message || error.response?.data?.error || 'Invalid OTP. Please try again.';
            toast.error(errorMessage);
        }
    };

    const handleResendOtp = async () => {
        if (resendTimer > 0) return;
        
        try {
            await axios.post('http://localhost:8080/auth/phone/send-otp', { phoneNumber });
            toast.success('New OTP sent!');
            setResendTimer(300); // 5 minutes
        } catch (error) {
            console.error('Resend OTP error:', error);
            toast.error('Failed to resend OTP');
        }
    };

    const toggleForm = () => {
        if (view === 'login') {
            setView('signup'); // Switch to signup
        } else if (view === 'signup') {
            setView('login'); // Switch to login
        } else {
            setView('login'); // From SSO to login
        }
        setEmail('');
        setPassword('');
        setFullName('');
    };

    return (
        <div className={`min-h-screen flex ${isDarkMode ? 'bg-[#0B1120]' : 'bg-white'}`}>
            {/* Theme Toggle Button */}
            <button
                onClick={toggleTheme}
                className={`fixed top-8 right-8 z-50 p-3 rounded-full border shadow-sm transition-all hover:scale-110 ${isDarkMode ? 'bg-[#1A202C] border-slate-700' : 'bg-slate-50 border-slate-200'}`}
                aria-label="Toggle theme"
            >
                {isDarkMode ? (
                    <svg className="w-5 h-5 text-[#1e40af]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                ) : (
                    <svg className="w-5 h-5 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                    </svg>
                )}
            </button>

            {/* Left Panel - Branding Content */}
            <div className={`hidden lg:flex lg:w-1/2 p-8 flex-col ${isDarkMode ? 'bg-[#1A202C]' : 'bg-slate-50'}`}>
                <div className="mb-8">
                    <JivvonLogo />
                </div>
                <div className="max-w-md mx-auto flex-1 flex flex-col justify-center">
                    <h1 className={`text-3xl font-bold mb-3 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Patient & Family Care, Simplified.</h1>
                    <p className={`text-base mb-6 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                        Welcome to JIVVON, the next-generation EMR designed for modern healthcare providers and their patients.
                    </p>
                    <div className="space-y-4">
                        <div className="flex items-start gap-3 p-3">
                            <div className={`p-2 rounded-lg ${isDarkMode ? 'bg-[#1133a2]/20' : 'bg-[#1133a2]/10'}`}>
                                <svg className="w-5 h-5 text-[#1133a2]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                </svg>
                            </div>
                            <div>
                                <h3 className={`font-semibold mb-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Trust & Security</h3>
                                <p className={`text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>HIPAA-compliant data encryption ensures your family records are always safe.</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3 p-3">
                            <div className={`p-2 rounded-lg ${isDarkMode ? 'bg-[#1133a2]/20' : 'bg-[#1133a2]/10'}`}>
                                <svg className="w-5 h-5 text-[#1133a2]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                            </div>
                            <div>
                                <h3 className={`font-semibold mb-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Family Management</h3>
                                <p className={`text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Manage health records for multiple family members from a single dashboard.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Right Panel - Auth Form */}
            <div className={`w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-8 ${isDarkMode ? 'bg-[#0B1120]' : 'bg-white'}`}>
                <div className="w-full max-w-md">
                    {/* Mobile Logo - Only show on mobile */}
                    <div className="lg:hidden flex items-center justify-center mb-8">
                        <JivvonLogo />
                    </div>

                    {/* Main Card */}
                    <div className={`p-6 sm:p-8 rounded-3xl border shadow-xl transition-all ${isDarkMode ? 'bg-[#1A202C] border-white/5 shadow-[#1e40af]/10' : 'bg-white border-slate-100 shadow-slate-200/50'}`}>
                    <div className="text-center mb-6">
                        <h2 className={`text-xl sm:text-2xl font-semibold mb-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Login to JIVVON</h2>
                        <p className={`text-sm font-light ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Secure access to your family health records</p>
                    </div>

                    {view === 'sso' ? (
                        <>
                            <div className="space-y-3">
                                <button onClick={handleGoogleLogin} className={`w-full flex items-center justify-center gap-2 py-3 px-4 border rounded-full shadow-sm text-sm font-medium focus:outline-none transition-all ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-slate-200 hover:bg-slate-800' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`} type="button">
                                    <GoogleIcon />
                                    Continue with Google
                                </button>
                                <button onClick={() => setView('phone')} className={`w-full flex items-center justify-center gap-2 py-3 px-4 border rounded-full shadow-sm text-sm font-medium focus:outline-none transition-all ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-slate-200 hover:bg-slate-800' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`} type="button">
                                    <PhoneIcon />
                                    Continue with Phone
                                </button>
                            </div>

                            <div className="relative py-4">
                                <div aria-hidden="true" className="absolute inset-0 flex items-center">
                                    <div className={`w-full border-t ${isDarkMode ? 'border-slate-700/50' : 'border-slate-100'}`}></div>
                                </div>
                                <div className="relative flex justify-center text-xs uppercase tracking-widest font-semibold">
                                    <span className={`px-3 ${isDarkMode ? 'bg-[#1A202C] text-slate-500' : 'bg-white text-slate-400'}`}>or</span>
                                </div>
                            </div>

                            <button 
                                onClick={() => setView('login')} 
                                className={`w-full py-3 font-semibold rounded-full shadow-lg transition-all transform hover:scale-[1.02] active:scale-[0.98] ${isDarkMode ? 'bg-[#1133a2] hover:bg-[#1133a2]/90 text-white shadow-[#1133a2]/10' : 'bg-[#1133a2] text-white shadow-[#1133a2]/20'}`} 
                                type="button"
                            >
                                Continue with Email
                            </button>

                            <div className="mt-8 text-center">
                                <p className={`text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                    New to JIVVON? <button onClick={() => setView('signup')} className={`font-semibold hover:underline text-[#1e40af]`}>Create an account</button>
                                </p>
                            </div>
                        </>
                    ) : view === 'login' ? (
                        <>
                            <div className="space-y-3 mb-5">
                                <button onClick={handleGoogleLogin} className={`w-full flex items-center justify-center gap-2 py-3 px-4 border rounded-full shadow-sm text-sm font-medium focus:outline-none transition-all ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-slate-200 hover:bg-slate-800' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`} type="button">
                                    <GoogleIcon />
                                    Continue with Google
                                </button>
                                <button onClick={() => setView('phone')} className={`w-full flex items-center justify-center gap-2 py-3 px-4 border rounded-full shadow-sm text-sm font-medium focus:outline-none transition-all ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-slate-200 hover:bg-slate-800' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`} type="button">
                                    <PhoneIcon />
                                    Continue with Phone
                                </button>
                            </div>

                            <div className="relative mb-5">
                                <div className="absolute inset-0 flex items-center">
                                    <div className={`w-full border-t ${isDarkMode ? 'border-slate-700/50' : 'border-slate-100'}`}></div>
                                </div>
                                <div className="relative flex justify-center text-xs uppercase tracking-widest font-semibold">
                                    <span className={`px-3 ${isDarkMode ? 'bg-[#1A202C] text-slate-500' : 'bg-white text-slate-400'}`}>or continue with email</span>
                                </div>
                            </div>

                            <form onSubmit={handleAuthAction} className="space-y-4 mb-5">
                                <div>
                                    <label className={`block text-sm font-medium mb-1.5 ml-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`} htmlFor="email">Email Address</label>
                                    <input value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={`w-full px-4 py-3 rounded-full border outline-none transition-all ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-white placeholder:text-slate-600 focus:ring-2 focus:ring-[#1e40af] focus:border-transparent' : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-[#1e40af] focus:border-transparent'}`} id="email" name="email" placeholder="name@email.com" required type="email" />
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1.5 ml-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`} htmlFor="password">Password</label>
                                    <input value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className={`w-full px-4 py-3 rounded-full border outline-none transition-all ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-white placeholder:text-slate-600 focus:ring-2 focus:ring-[#1e40af] focus:border-transparent' : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-[#1e40af] focus:border-transparent'}`} id="password" name="password" placeholder="��������" required type="password" />
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center">
                                        <input className={`h-4 w-4 rounded border focus:ring-2 ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-[#1e40af] focus:ring-[#1e40af]' : 'border-slate-300 bg-white text-[#1e40af] focus:ring-[#1e40af]'}`} id="remember-me" name="remember-me" type="checkbox" />
                                        <label className={`ml-2 block text-sm ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`} htmlFor="remember-me">Remember me</label>
                                    </div>
                                    <div className="text-sm">
                                        <a className={`font-medium ${isDarkMode ? 'text-[#1e40af] hover:underline' : 'text-[#1e40af] hover:underline'}`} href="#">Forgot password?</a>
                                    </div>
                                </div>
                                <button className={`w-full py-3 font-semibold rounded-full shadow-lg transition-all transform hover:scale-[1.02] active:scale-[0.98] ${isDarkMode ? 'bg-[#1133a2] hover:bg-[#1133a2]/90 text-white shadow-[#1133a2]/10' : 'bg-[#1133a2] text-white shadow-[#1133a2]/20'}`} type="submit">
                                    Continue with Email
                                </button>
                            </form>

                            <div className="mt-8 text-center">
                                <p className={`text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                    New to JIVVON? <button onClick={toggleForm} className={`font-semibold hover:underline text-[#1e40af]`}>Create an account</button>
                                </p>
                            </div>
                        </>
                    ) : view === 'signup' ? (
                        <>
                            <div className="space-y-3 mb-5">
                                <button onClick={handleGoogleLogin} className={`w-full flex items-center justify-center gap-2 py-3 px-4 border rounded-full shadow-sm text-sm font-medium focus:outline-none transition-all ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-slate-200 hover:bg-slate-800' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`} type="button">
                                    <GoogleIcon />
                                    Continue with Google
                                </button>
                                <button onClick={() => setView('phone')} className={`w-full flex items-center justify-center gap-2 py-3 px-4 border rounded-full shadow-sm text-sm font-medium focus:outline-none transition-all ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-slate-200 hover:bg-slate-800' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`} type="button">
                                    <PhoneIcon />
                                    Continue with Phone
                                </button>
                            </div>
                            <div className="relative mb-5">
                                <div className="absolute inset-0 flex items-center">
                                    <div className={`w-full border-t ${isDarkMode ? 'border-slate-700/50' : 'border-slate-100'}`}></div>
                                </div>
                                <div className="relative flex justify-center text-xs uppercase tracking-widest font-semibold">
                                    <span className={`px-3 ${isDarkMode ? 'bg-[#1A202C] text-slate-500' : 'bg-white text-slate-400'}`}>Or sign up with email</span>
                                </div>
                            </div>
                            <form onSubmit={handleAuthAction} className="space-y-4 mb-5">
                                <div>
                                    <label className={`block text-sm font-medium mb-1.5 ml-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`} htmlFor="fullName-signup">Full Name</label>
                                    <input value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" className={`w-full px-4 py-3 rounded-full border outline-none transition-all ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-white placeholder:text-slate-600 focus:ring-2 focus:ring-[#1e40af] focus:border-transparent' : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-[#1e40af] focus:border-transparent'}`} id="fullName-signup" name="fullName" placeholder="John Doe" required type="text" />
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1.5 ml-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`} htmlFor="email-signup">Email Address</label>
                                    <input value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={`w-full px-4 py-3 rounded-full border outline-none transition-all ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-white placeholder:text-slate-600 focus:ring-2 focus:ring-[#1e40af] focus:border-transparent' : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-[#1e40af] focus:border-transparent'}`} id="email-signup" name="email" placeholder="name@email.com" required type="email" />
                                </div>
                                <div>
                                    <label className={`block text-sm font-medium mb-1.5 ml-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`} htmlFor="password-signup">Password</label>
                                    <input value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className={`w-full px-4 py-3 rounded-full border outline-none transition-all ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-white placeholder:text-slate-600 focus:ring-2 focus:ring-[#1e40af] focus:border-transparent' : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-[#1e40af] focus:border-transparent'}`} id="password-signup" name="password" placeholder="��������" required type="password" />
                                </div>
                                <button className={`w-full py-3 font-semibold rounded-full shadow-lg transition-all transform hover:scale-[1.02] active:scale-[0.98] ${isDarkMode ? 'bg-[#1133a2] hover:bg-[#1133a2]/90 text-white shadow-[#1133a2]/10' : 'bg-[#1133a2] text-white shadow-[#1133a2]/20'}`} type="submit">
                                    Create Account
                                </button>
                            </form>
                            <div className="mt-8 text-center">
                                <p className={`text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                    Already have an account? <button onClick={() => setView('login')} className={`font-semibold hover:underline ${isDarkMode ? 'text-[#1e40af]' : 'text-[#1e40af]'}`}>Log In</button>
                                </p>
                            </div>
                        </>
                    ) : view === 'phone' ? (
                        <>
                            <form onSubmit={handlePhoneLogin} className="space-y-4 mb-5">
                                <div>
                                    <label className={`block text-sm font-medium mb-1.5 ml-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`} htmlFor="phoneNumber">Phone Number</label>
                                    <div className="relative">
                                        <input 
                                            value={phoneNumber} 
                                            onChange={(e) => setPhoneNumber(e.target.value)} 
                                            className={`w-full px-4 py-3 rounded-full border outline-none transition-all ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-white placeholder:text-slate-600 focus:ring-2 focus:ring-[#1e40af] focus:border-transparent' : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-[#1e40af] focus:border-transparent'}`} 
                                            id="phoneNumber" 
                                            name="phoneNumber" 
                                            placeholder="+1234567890" 
                                            required 
                                            type="tel" 
                                        />
                                    </div>
                                    <p className={`text-xs mt-2 ml-4 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Enter with country code (e.g., +1 for US, +91 for India)</p>
                                </div>
                                
                                <button 
                                    className={`w-full py-3 font-semibold rounded-full shadow-lg transition-all transform hover:scale-[1.02] active:scale-[0.98] ${isDarkMode ? 'bg-[#1133a2] hover:bg-[#1133a2]/90 text-white shadow-[#1133a2]/10' : 'bg-[#1133a2] text-white shadow-[#1133a2]/20'}`} 
                                    type="submit"
                                >
                                    Send OTP
                                </button>
                            </form>

                            <div className="text-center">
                                <button 
                                    onClick={() => setView('sso')} 
                                    className={`text-sm font-medium ${isDarkMode ? 'text-slate-400 hover:text-[#1e40af]' : 'text-slate-500 hover:text-[#1e40af]'}`}
                                >
                                    ? Back to other options
                                </button>
                            </div>
                        </>
                    ) : view === 'phone-verify' ? (
                        <>
                            <div className="mb-6">
                                <p className={`text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                                    We sent a 6-digit code to <span className="font-semibold">{phoneNumber}</span>
                                </p>
                            </div>

                            <form onSubmit={handleVerifyOtp} className="space-y-4 mb-5">
                                <div>
                                    <label className={`block text-sm font-medium mb-1.5 ml-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`} htmlFor="otp">Enter OTP</label>
                                    <input 
                                        value={otp} 
                                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} 
                                        className={`w-full px-4 py-3 rounded-full border outline-none transition-all text-center text-2xl tracking-widest ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-white placeholder:text-slate-600 focus:ring-2 focus:ring-[#1e40af] focus:border-transparent' : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-[#1e40af] focus:border-transparent'}`} 
                                        id="otp" 
                                        name="otp" 
                                        placeholder="000000" 
                                        required 
                                        maxLength="6"
                                        type="text" 
                                        inputMode="numeric"
                                        pattern="[0-9]{6}"
                                    />
                                </div>

                                <div className={`text-sm text-center ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                                    {resendTimer > 0 ? (
                                        <p>Resend OTP in {Math.floor(resendTimer / 60)}:{(resendTimer % 60).toString().padStart(2, '0')}</p>
                                    ) : (
                                        <button 
                                            type="button" 
                                            onClick={handleResendOtp} 
                                            className={`font-semibold ${isDarkMode ? 'text-[#1e40af] hover:underline' : 'text-[#1e40af] hover:underline'}`}
                                        >
                                            Resend OTP
                                        </button>
                                    )}
                                </div>
                                
                                <button 
                                    className={`w-full py-3 font-semibold rounded-full shadow-lg transition-all transform hover:scale-[1.02] active:scale-[0.98] ${isDarkMode ? 'bg-[#1133a2] hover:bg-[#1133a2]/90 text-white shadow-[#1133a2]/10' : 'bg-[#1133a2] text-white shadow-[#1133a2]/20'}`} 
                                    type="submit"
                                >
                                    Verify OTP
                                </button>
                            </form>

                            <div className="text-center">
                                <button 
                                    onClick={() => { setView('phone'); setOtpSent(false); setOtp(''); }} 
                                    className={`text-sm font-medium ${isDarkMode ? 'text-slate-400 hover:text-[#1e40af]' : 'text-slate-500 hover:text-[#1e40af]'}`}
                                >
                                    ? Change phone number
                                </button>
                            </div>
                        </>
                    ) : null}
                </div>

                {/* Footer Links */}
                <div className="mt-8 flex flex-wrap justify-center gap-6 text-xs font-medium">
                    <a className={`transition-colors ${isDarkMode ? 'text-slate-500 hover:text-[#1e40af]' : 'text-slate-400 hover:text-[#1e40af]'}`} href="#">Privacy Policy</a>
                    <a className={`transition-colors ${isDarkMode ? 'text-slate-500 hover:text-[#1e40af]' : 'text-slate-400 hover:text-[#1e40af]'}`} href="#">Terms of Service</a>
                    <a className={`transition-colors ${isDarkMode ? 'text-slate-500 hover:text-[#1e40af]' : 'text-slate-400 hover:text-[#1e40af]'}`} href="#">Help Center</a>
                </div>
            </div>
        </div>
        </div>
    );
}
