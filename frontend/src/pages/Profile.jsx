import { useState, useEffect } from 'react';
import { User, Mail, Phone, Calendar, Shield, Camera, Save, Bell, Lock, LogOut } from 'lucide-react';

function Profile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('personal');
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    gender: '',
    address: '',
    emergencyContact: '',
    bloodType: ''
  });

  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    pushNotifications: true,
    smsNotifications: false,
    medicationReminders: true,
    appointmentReminders: true,
    weeklyReports: false
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:8080/api/users/profile', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setUser(data);
        setFormData({
          fullName: data.fullName || '',
          email: data.email || '',
          phone: data.phone || '',
          dateOfBirth: data.dateOfBirth || '',
          gender: data.gender || '',
          address: data.address || '',
          emergencyContact: data.emergencyContact || '',
          bloodType: data.bloodType || ''
        });
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:8080/api/users/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      if (response.ok) {
        alert('Profile updated successfully!');
      }
    } catch (error) {
      console.error('Error updating profile:', error);
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'personal', label: 'Personal Info', icon: User },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Lock }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 rounded-full animate-spin" 
             style={{ borderColor: 'var(--accent-primary)', borderTopColor: 'transparent' }}></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Profile Settings
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Manage your account settings and preferences
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar - Profile Card */}
        <div className="lg:col-span-1">
          <div className="rounded-xl p-6 text-center" style={{ backgroundColor: 'var(--bg-secondary)' }}>
            {/* Avatar */}
            <div className="relative inline-block mb-4">
              <div className="w-24 h-24 rounded-full flex items-center justify-center text-3xl font-bold text-white"
                   style={{ backgroundColor: 'var(--accent-primary)' }}>
                {formData.fullName ? formData.fullName.charAt(0).toUpperCase() : 'U'}
              </div>
              <button className="absolute bottom-0 right-0 w-8 h-8 rounded-full flex items-center justify-center text-white"
                      style={{ backgroundColor: 'var(--accent-secondary)' }}>
                <Camera className="w-4 h-4" />
              </button>
            </div>
            
            <h3 className="font-semibold text-lg" style={{ color: 'var(--text-primary)' }}>
              {formData.fullName || 'User'}
            </h3>
            <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
              {formData.email}
            </p>

            {/* Quick Stats */}
            <div className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--border-color)' }}>
              <div className="flex justify-between text-sm">
                <span style={{ color: 'var(--text-secondary)' }}>Member Since</span>
                <span style={{ color: 'var(--text-primary)' }}>Jan 2024</span>
              </div>
              <div className="flex justify-between text-sm">
                <span style={{ color: 'var(--text-secondary)' }}>Blood Type</span>
                <span className="px-2 py-0.5 rounded text-xs font-medium"
                      style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444' }}>
                  {formData.bloodType || 'Not Set'}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span style={{ color: 'var(--text-secondary)' }}>Family Group</span>
                <span style={{ color: 'var(--text-primary)' }}>Active</span>
              </div>
            </div>

            {/* Logout Button */}
            <button className="w-full mt-6 py-2 rounded-lg flex items-center justify-center gap-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    style={{ border: '1px solid #ef4444' }}
                    onClick={() => {
                      localStorage.removeItem('token');
                      window.location.href = '/login';
                    }}>
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-3">
          {/* Tabs */}
          <div className="flex gap-1 p-1 rounded-lg mb-6" style={{ backgroundColor: 'var(--bg-secondary)' }}>
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition-all ${
                  activeTab === tab.id ? 'shadow-sm' : ''
                }`}
                style={{
                  backgroundColor: activeTab === tab.id ? 'var(--bg-primary)' : 'transparent',
                  color: activeTab === tab.id ? 'var(--accent-primary)' : 'var(--text-secondary)'
                }}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="rounded-xl p-6" style={{ backgroundColor: 'var(--bg-secondary)' }}>
            {activeTab === 'personal' && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Personal Information
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5" style={{ color: 'var(--text-muted)' }} />
                      <input
                        type="text"
                        value={formData.fullName}
                        onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg border focus:outline-none focus:ring-2"
                        style={{ 
                          backgroundColor: 'var(--bg-primary)', 
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-primary)',
                          '--tw-ring-color': 'var(--accent-primary)'
                        }}
                        placeholder="Enter your full name"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5" style={{ color: 'var(--text-muted)' }} />
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg border focus:outline-none focus:ring-2"
                        style={{ 
                          backgroundColor: 'var(--bg-primary)', 
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-primary)',
                          '--tw-ring-color': 'var(--accent-primary)'
                        }}
                        placeholder="Enter your email"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                      Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5" style={{ color: 'var(--text-muted)' }} />
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg border focus:outline-none focus:ring-2"
                        style={{ 
                          backgroundColor: 'var(--bg-primary)', 
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-primary)',
                          '--tw-ring-color': 'var(--accent-primary)'
                        }}
                        placeholder="Enter your phone number"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                      Date of Birth
                    </label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5" style={{ color: 'var(--text-muted)' }} />
                      <input
                        type="date"
                        value={formData.dateOfBirth}
                        onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg border focus:outline-none focus:ring-2"
                        style={{ 
                          backgroundColor: 'var(--bg-primary)', 
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-primary)',
                          '--tw-ring-color': 'var(--accent-primary)'
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                      Gender
                    </label>
                    <select
                      value={formData.gender}
                      onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-lg border focus:outline-none focus:ring-2"
                      style={{ 
                        backgroundColor: 'var(--bg-primary)', 
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                        '--tw-ring-color': 'var(--accent-primary)'
                      }}
                    >
                      <option value="">Select Gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                      <option value="prefer-not">Prefer not to say</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                      Blood Type
                    </label>
                    <select
                      value={formData.bloodType}
                      onChange={(e) => setFormData({ ...formData, bloodType: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-lg border focus:outline-none focus:ring-2"
                      style={{ 
                        backgroundColor: 'var(--bg-primary)', 
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                        '--tw-ring-color': 'var(--accent-primary)'
                      }}
                    >
                      <option value="">Select Blood Type</option>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                      Address
                    </label>
                    <textarea
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      rows={3}
                      className="w-full px-4 py-2.5 rounded-lg border focus:outline-none focus:ring-2 resize-none"
                      style={{ 
                        backgroundColor: 'var(--bg-primary)', 
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                        '--tw-ring-color': 'var(--accent-primary)'
                      }}
                      placeholder="Enter your address"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                      Emergency Contact
                    </label>
                    <input
                      type="text"
                      value={formData.emergencyContact}
                      onChange={(e) => setFormData({ ...formData, emergencyContact: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-lg border focus:outline-none focus:ring-2"
                      style={{ 
                        backgroundColor: 'var(--bg-primary)', 
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                        '--tw-ring-color': 'var(--accent-primary)'
                      }}
                      placeholder="Name - Phone Number"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-lg text-white font-medium transition-opacity hover:opacity-90 disabled:opacity-50"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    <Save className="w-4 h-4" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Notification Preferences
                </h3>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Choose how you want to receive notifications and updates
                </p>

                <div className="space-y-4">
                  {[
                    { key: 'emailNotifications', label: 'Email Notifications', desc: 'Receive updates via email' },
                    { key: 'pushNotifications', label: 'Push Notifications', desc: 'Get notified on your device' },
                    { key: 'smsNotifications', label: 'SMS Notifications', desc: 'Receive text message alerts' },
                    { key: 'medicationReminders', label: 'Medication Reminders', desc: 'Daily medication reminders' },
                    { key: 'appointmentReminders', label: 'Appointment Reminders', desc: 'Upcoming appointment alerts' },
                    { key: 'weeklyReports', label: 'Weekly Reports', desc: 'Weekly health summary emails' }
                  ].map(item => (
                    <div key={item.key} className="flex items-center justify-between p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-primary)' }}>
                      <div>
                        <p className="font-medium" style={{ color: 'var(--text-primary)' }}>{item.label}</p>
                        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{item.desc}</p>
                      </div>
                      <button
                        onClick={() => setNotifications({ ...notifications, [item.key]: !notifications[item.key] })}
                        className={`w-12 h-6 rounded-full transition-colors relative ${
                          notifications[item.key] ? '' : 'bg-gray-300 dark:bg-gray-600'
                        }`}
                        style={{ backgroundColor: notifications[item.key] ? 'var(--accent-primary)' : undefined }}
                      >
                        <span 
                          className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                            notifications[item.key] ? 'translate-x-6' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Security Settings
                </h3>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Manage your password and security preferences
                </p>

                <div className="space-y-4">
                  {/* Change Password */}
                  <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-primary)' }}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg flex items-center justify-center" 
                             style={{ backgroundColor: 'var(--accent-primary)', opacity: 0.1 }}>
                          <Lock className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
                        </div>
                        <div>
                          <p className="font-medium" style={{ color: 'var(--text-primary)' }}>Password</p>
                          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Last changed 30 days ago</p>
                        </div>
                      </div>
                      <button className="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                              style={{ 
                                backgroundColor: 'transparent',
                                border: '1px solid var(--border-color)',
                                color: 'var(--text-primary)'
                              }}>
                        Change
                      </button>
                    </div>
                  </div>

                  {/* Two-Factor Auth */}
                  <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-primary)' }}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg flex items-center justify-center" 
                             style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                          <Shield className="w-5 h-5 text-green-500" />
                        </div>
                        <div>
                          <p className="font-medium" style={{ color: 'var(--text-primary)' }}>Two-Factor Authentication</p>
                          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Add an extra layer of security</p>
                        </div>
                      </div>
                      <button className="px-4 py-2 rounded-lg text-sm font-medium text-white"
                              style={{ backgroundColor: 'var(--accent-primary)' }}>
                        Enable
                      </button>
                    </div>
                  </div>

                  {/* Active Sessions */}
                  <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-primary)' }}>
                    <h4 className="font-medium mb-4" style={{ color: 'var(--text-primary)' }}>Active Sessions</h4>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between py-2">
                        <div className="flex items-center gap-3">
                          <div className="w-2 h-2 rounded-full bg-green-500"></div>
                          <div>
                            <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Current Session</p>
                            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Windows • Chrome • Active now</p>
                          </div>
                        </div>
                        <span className="text-xs px-2 py-1 rounded" 
                              style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: '#22c55e' }}>
                          Current
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Delete Account */}
                  <div className="p-4 rounded-lg border border-red-200 dark:border-red-900" style={{ backgroundColor: 'rgba(239, 68, 68, 0.05)' }}>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-red-600">Delete Account</p>
                        <p className="text-sm text-red-500/70">Permanently delete your account and all data</p>
                      </div>
                      <button className="px-4 py-2 rounded-lg text-sm font-medium text-red-600 border border-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Profile;
