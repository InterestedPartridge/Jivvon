import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI, patientAPI } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    
    if (token && savedUser) {
      setUser(JSON.parse(savedUser));
      loadPatientProfile();
    } else {
      setLoading(false);
    }
  }, []);

  const loadPatientProfile = async () => {
    try {
      const response = await patientAPI.getMyProfile();
      setPatient(response.data);
      // Store patientId in localStorage for easy access
      if (response.data && response.data.id) {
        localStorage.setItem('patientId', response.data.id.toString());
      }
    } catch (error) {
      console.error('Failed to load patient profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    console.log('🟢 AuthContext.login() called with email:', email);
    console.log('🟢 Calling authAPI.login() -> POST /auth/login');
    const response = await authAPI.login({ email, password });
    console.log('🟢 Login response received:', response.data);
    const { accessToken, ...userData } = response.data;
    
    localStorage.setItem('token', accessToken);
    localStorage.setItem('user', JSON.stringify({ email }));
    setUser({ email, ...userData });
    
    await loadPatientProfile();
    return response.data;
  };

  const register = async (data) => {
    console.log('🔵 AuthContext.register() called with:', { ...data, password: '***' });
    console.log('🔵 Calling authAPI.register() -> POST /auth/register');
    const response = await authAPI.register(data);
    console.log('🔵 Register response received:', response.data);
    const { accessToken, ...userData } = response.data;
    
    localStorage.setItem('token', accessToken);
    // Don't store fullName from registration - let it come from patient profile
    localStorage.setItem('user', JSON.stringify({ email: data.email }));
    setUser({ email: data.email, ...userData });
    
    // Wait for patient profile to load - this is critical for correct name display
    await loadPatientProfile();
    return response.data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('patientId');
    setUser(null);
    setPatient(null);
  };

  const refreshPatient = async () => {
    await loadPatientProfile();
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      patient, 
      loading, 
      login, 
      register, 
      logout,
      refreshPatient,
      setUser,
      loadPatientProfile,
      isAuthenticated: !!user 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
