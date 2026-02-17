import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { 
  LayoutDashboard, 
  Users, 
  Calendar, 
  Pill, 
  FileText, 
  Activity,
  Settings,
  LogOut,
  Bell,
  Sun,
  Moon,
  Menu,
  X
} from 'lucide-react';
import { useState } from 'react';
import GlobalSearch from './GlobalSearch';

// JIVVON Logo Component - Droplet Icon Only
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

// JIVVON Full Horizontal Logo - Using SVG with proper alignment
const JivvonLogo = () => (
  <svg viewBox="0 0 280 64" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto">
    {/* Droplet with Medical Cross */}
    <g transform="translate(0, 0)">
      <path
        d="M32,3.2 C32,3.2 54.4,16 54.4,38.4 C54.4,54.4 44.8,60.8 32,60.8 C32,60.8 32,32 32,3.2 C19.2,22.4 9.6,38.4 9.6,48 C9.6,54.4 16,60.8 32,60.8"
        fill="#1133a2"
      />
      <rect fill="white" height="10.24" rx="0.64" width="3.2" x="30.4" y="30.08" />
      <rect fill="white" height="3.2" rx="0.64" width="10.24" x="26.88" y="33.6" />
    </g>
    
    {/* JIVVON Text */}
    <text x="72" y="38" fontFamily="Inter, sans-serif" fontSize="32" fontWeight="700" fill="#1133a2" letterSpacing="-0.5">JIVVON</text>
    
    {/* Precision for Life Slogan */}
    <text x="72" y="54" fontFamily="Inter, sans-serif" fontSize="8" fontWeight="500" fill="#1133a2" letterSpacing="1.6">PRECISION FOR LIFE</text>
  </svg>
);

export default function Layout() {
  const { user, patient, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(false); // New state for desktop sidebar expansion

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Color scheme - JIVVON Royal Blue theme (Light mode only for v1)
  const sidebarBg = '#FFFFFF';
  const mainBg = '#F8F9FB';
  const textColor = '#111827';
  const subtextColor = '#64748B';
  const accentColor = '#0B39A8'; // JIVVON Primary Blue
  const hoverBg = '#EEF2FF';
  const activeBg = '#0B39A8'; // JIVVON Primary Blue
  const borderColor = '#F1F5F9';

  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/vitals', icon: Activity, label: 'Vitals' },
    { to: '/documents', icon: FileText, label: 'Documents' },
    { to: '/appointments', icon: Calendar, label: 'Appointments' },
    { to: '/medications', icon: Pill, label: 'Medications' },
    { to: '/family', icon: Users, label: 'Family' },
  ];

  // Use patient profile name from backend ONLY (not localStorage)
  // This ensures we always use the name from completed profile, not OAuth2 encoded name
  const displayName = patient?.fullName && patient.fullName !== 'Not specified' 
    ? patient.fullName 
    : 'User';

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: mainBg }}>
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Collapsible Fixed Sidebar - Desktop */}
      <aside 
        className={`hidden md:flex fixed inset-y-0 left-0 z-50 transform transition-all duration-300 ease-in-out ${
          sidebarExpanded ? 'w-64' : 'w-20'
        } flex-col pt-6 pb-8 m-4 rounded-[2rem] shadow-[0_8px_30px_rgba(0,0,0,0.08)] backdrop-blur-xl`}
        style={{ 
          backgroundColor: 'rgba(255, 255, 255, 0.85)',
          border: `1px solid rgba(241, 245, 249, 0.8)`
        }}
        onMouseEnter={() => setSidebarExpanded(true)}
        onMouseLeave={() => setSidebarExpanded(false)}
      >
        {/* Logo */}
        <div className="mb-6 px-5 flex items-center" style={{ height: '32px' }}>
          {sidebarExpanded ? (
            <div className="w-full">
              <JivvonLogo />
            </div>
          ) : (
            <div className="w-7 h-7 mx-auto" style={{ color: accentColor }}>
              <JivvonLogoIcon />
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex flex-col gap-3 w-full px-3">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className="group relative"
            >
              {({ isActive }) => (
                <div 
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                    sidebarExpanded ? 'justify-start' : 'justify-center'
                  }`}
                  style={{
                    backgroundColor: isActive ? activeBg : 'transparent',
                    color: isActive ? '#ffffff' : subtextColor,
                    boxShadow: isActive ? '0 4px 20px rgba(11, 57, 168, 0.2)' : 'none'
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = hoverBg;
                      e.currentTarget.style.color = accentColor;
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.color = subtextColor;
                    }
                  }}
                >
                  <item.icon className="w-5 h-5 flex-shrink-0" strokeWidth={isActive ? 2.5 : 2} />
                  {sidebarExpanded && (
                    <span className="text-sm font-semibold whitespace-nowrap overflow-hidden">
                      {item.label}
                    </span>
                  )}
                </div>
              )}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Top header - Search bar + User info */}
        <header 
          className="flex items-center justify-between px-4 sm:px-6 md:px-12 py-4 md:py-6 sticky top-0 z-10 md:ml-28 backdrop-blur-xl"
          style={{ 
            backgroundColor: 'rgba(248, 249, 251, 0.85)',
            borderBottom: `1px solid rgba(241, 245, 249, 0.8)`
          }}
        >
          {/* Mobile menu button */}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="md:hidden p-2 rounded-xl mr-4"
            style={{ color: textColor, backgroundColor: hoverBg }}
          >
            {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

          {/* Left: Search bar */}
          <div className="flex items-center gap-6 flex-1">
            <GlobalSearch />
          </div>

          {/* Right side: Notifications + User info */}
          <div className="flex items-center gap-6">
            {/* Notifications */}
            <button 
              className="relative size-11 flex items-center justify-center rounded-2xl border transition-colors"
              style={{
                backgroundColor: sidebarBg,
                borderColor: borderColor,
                color: subtextColor
              }}
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-3 right-3 size-2 rounded-full ring-2" style={{ backgroundColor: accentColor, ringColor: sidebarBg }}></span>
            </button>

            {/* User Info + Avatar */}
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-sm leading-none">
                  <span className="font-normal text-slate-500">{displayName.split(' ')[0] || 'User'}</span>{' '}
                  <span className="font-extrabold text-primary">{displayName.split(' ').slice(1).join(' ') || ''}</span>
                </p>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-1">Patient Hub</p>
              </div>
              <button
                onClick={() => navigate('/profile')}
                className="size-11 rounded-full flex items-center justify-center hover:scale-105 transition-transform shadow-md"
                style={{ backgroundColor: '#0B39A8', color: '#FFFFFF' }}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </button>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 sm:p-5 md:p-6 overflow-auto md:ml-28" style={{ backgroundColor: '#F9FAFB' }}>
          <Outlet />
        </main>
      </div>

      {/* Mobile Sidebar (Full width with text) */}
      {sidebarOpen && (
        <aside 
          className="md:hidden fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 ease-in-out backdrop-blur-xl"
          style={{ 
            backgroundColor: 'rgba(255, 255, 255, 0.92)',
            borderRight: `1px solid rgba(241, 245, 249, 0.8)`
          }}
        >
          <div className="flex flex-col h-full">
            {/* Logo */}
            <div className="p-6">
              <JivvonLogo />
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-4 space-y-2">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className="flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all duration-200"
                  style={({ isActive }) => ({
                    backgroundColor: isActive ? activeBg : 'transparent',
                    color: isActive ? '#ffffff' : subtextColor,
                    boxShadow: isActive ? '0 4px 20px rgba(11, 57, 168, 0.2)' : 'none',
                    fontWeight: isActive ? '700' : '600'
                  })}
                >
                  {({ isActive }) => (
                    <>
                      <item.icon className="w-5 h-5" strokeWidth={isActive ? 2.5 : 2} />
                      <span className="text-sm">{item.label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </nav>

            {/* Bottom section */}
            <div className="p-6 mt-auto">
              <div 
                className="border rounded-2xl p-4"
                style={{ 
                  backgroundColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.03)' : '#F8FAFC',
                  borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#E2E8F0'
                }}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div 
                    className="size-10 rounded-full flex items-center justify-center text-white font-semibold text-sm"
                    style={{ backgroundColor: accentColor }}
                  >
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-bold" style={{ color: textColor }}>{displayName}</p>
                    <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: accentColor }}>
                      Family Admin
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 w-full transition-all rounded-xl p-2.5 hover:bg-slate-200/50 font-semibold"
                  style={{ color: subtextColor }}
                >
                  <LogOut className="w-4 h-4" />
                  <span className="text-sm">Logout</span>
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
