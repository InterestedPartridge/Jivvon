import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import axios from 'axios';

export default function ProfileCompletion() {
    const navigate = useNavigate();
    const toast = useToast();
    const { theme } = useTheme();
    const isDarkMode = theme === 'dark';

    // Form state
    const [formData, setFormData] = useState({
        fullName: '',
        dateOfBirth: '',
        gender: '',
        bloodGroup: '',
        phone: '',
        heightCm: '',
        weightKg: '',
        emergencyContactName: '',
        emergencyContactPhone: '',
        knownAllergies: '',
        chronicConditions: '',
        address: ''
    });

    const [step, setStep] = useState(1); // 1 = Essential, 2 = Additional
    const [loading, setLoading] = useState(true);

    const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
    const genders = ['MALE', 'FEMALE', 'OTHER'];

    // Fetch existing profile data when component mounts
    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const token = localStorage.getItem('token');
                const storedUser = localStorage.getItem('user');
                let storedFullName = '';
                
                // Get name from stored user data (from OAuth2 or registration)
                if (storedUser) {
                    try {
                        const userData = JSON.parse(storedUser);
                        storedFullName = userData.fullName || '';
                    } catch (e) {
                        console.error('Error parsing stored user:', e);
                    }
                }
                
                const response = await axios.get('http://localhost:8080/api/profile', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                
                // Pre-fill form with existing data (especially fullName from registration)
                if (response.data) {
                    setFormData(prev => ({
                        ...prev,
                        // Prefer backend data, then stored user data, then existing form data
                        fullName: response.data.fullName || storedFullName || prev.fullName,
                        phone: response.data.phone || prev.phone,
                        dateOfBirth: response.data.dateOfBirth || prev.dateOfBirth,
                        gender: response.data.gender !== 'Not specified' ? response.data.gender : prev.gender,
                        bloodGroup: response.data.bloodGroup || prev.bloodGroup,
                    }));
                } else if (storedFullName) {
                    // If no backend profile yet, use stored user name
                    setFormData(prev => ({
                        ...prev,
                        fullName: storedFullName
                    }));
                }
            } catch (error) {
                console.error('Error fetching profile:', error);
                // Try to use stored user name if profile fetch fails
                const storedUser = localStorage.getItem('user');
                if (storedUser) {
                    try {
                        const userData = JSON.parse(storedUser);
                        if (userData.fullName) {
                            setFormData(prev => ({
                                ...prev,
                                fullName: userData.fullName
                            }));
                        }
                    } catch (e) {
                        console.error('Error parsing stored user:', e);
                    }
                }
            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmitEssential = (e) => {
        e.preventDefault();
        
        // Validate essential fields
        if (!formData.fullName || !formData.dateOfBirth || !formData.gender || !formData.bloodGroup || !formData.phone) {
            toast.error('Please fill in all required fields');
            return;
        }
        
        // Validate phone number format
        if (!/^[+]?[\d\s-]{7,15}$/.test(formData.phone)) {
            toast.error('Please enter a valid phone number');
            return;
        }
        
        // Validate date of birth is not in the future and person is not too old
        const dob = new Date(formData.dateOfBirth);
        const today = new Date();
        const age = Math.floor((today - dob) / (365.25 * 24 * 60 * 60 * 1000));
        if (dob > today) {
            toast.error('Date of birth cannot be in the future');
            return;
        }
        if (age > 150 || age < 0) {
            toast.error('Please enter a valid date of birth');
            return;
        }

        setStep(2); // Move to additional info
    };

    const handleSkipAdditional = async () => {
        await submitProfile(true);
    };

    const handleSubmitAll = async (e) => {
        e.preventDefault();
        
        // Validate numeric fields if provided
        if (formData.heightCm && (parseFloat(formData.heightCm) < 50 || parseFloat(formData.heightCm) > 300)) {
            toast.error('Height must be between 50 and 300 cm');
            return;
        }
        if (formData.weightKg && (parseFloat(formData.weightKg) < 1 || parseFloat(formData.weightKg) > 500)) {
            toast.error('Weight must be between 1 and 500 kg');
            return;
        }
        if (formData.emergencyContactPhone && !/^[+]?[\d\s-]{7,15}$/.test(formData.emergencyContactPhone)) {
            toast.error('Please enter a valid emergency contact phone number');
            return;
        }
        
        await submitProfile(false);
    };

    const submitProfile = async (skipOptional = false) => {
        try {
            const token = localStorage.getItem('token');
            
            const dataToSubmit = {
                ...formData,
                // Only include optional fields if not skipping
                heightCm: skipOptional ? null : (formData.heightCm ? parseFloat(formData.heightCm) : null),
                weightKg: skipOptional ? null : (formData.weightKg ? parseFloat(formData.weightKg) : null),
                emergencyContactName: skipOptional ? null : (formData.emergencyContactName || null),
                emergencyContactPhone: skipOptional ? null : (formData.emergencyContactPhone || null),
                knownAllergies: skipOptional ? null : (formData.knownAllergies || null),
                chronicConditions: skipOptional ? null : (formData.chronicConditions || null),
                address: skipOptional ? null : (formData.address || null),
            };

            await axios.post('http://localhost:8080/api/profile/complete', dataToSubmit, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            toast.success('Profile completed successfully!');
            navigate('/dashboard');
        } catch (error) {
            console.error('Profile completion error:', error);
            const errorMessage = error.response?.data?.message || 'Failed to complete profile';
            toast.error(errorMessage);
        }
    };

    if (loading) {
        return (
            <div className={`min-h-screen flex items-center justify-center p-6 ${isDarkMode ? 'bg-[#0B1120]' : 'bg-slate-50'}`}>
                <div className={`text-center ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1e40af] mx-auto mb-4"></div>
                    <p>Loading your profile...</p>
                </div>
            </div>
        );
    }

    return (
        <div className={`min-h-screen flex items-center justify-center p-6 ${isDarkMode ? 'bg-[#0B1120]' : 'bg-slate-50'}`}>
            <div className={`w-full max-w-2xl p-8 rounded-3xl border shadow-xl ${isDarkMode ? 'bg-[#1A202C] border-white/5' : 'bg-white border-slate-100'}`}>
                {/* Progress Indicator */}
                <div className="mb-8">
                    <div className="flex items-center justify-between mb-2">
                        <span className={`text-sm font-medium ${step === 1 ? (isDarkMode ? 'text-[#1e40af]' : 'text-[#1e40af]') : (isDarkMode ? 'text-slate-500' : 'text-slate-400')}`}>
                            Essential Info
                        </span>
                        <span className={`text-sm font-medium ${step === 2 ? (isDarkMode ? 'text-[#1e40af]' : 'text-[#1e40af]') : (isDarkMode ? 'text-slate-500' : 'text-slate-400')}`}>
                            Health Details
                        </span>
                    </div>
                    <div className={`w-full h-2 rounded-full ${isDarkMode ? 'bg-slate-700' : 'bg-slate-200'}`}>
                        <div 
                            className={`h-full rounded-full transition-all duration-300 ${isDarkMode ? 'bg-[#1e40af]' : 'bg-[#1e40af]'}`}
                            style={{ width: step === 1 ? '50%' : '100%' }}
                        />
                    </div>
                </div>

                <h2 className={`text-2xl font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                    {step === 1 ? 'Complete Your Profile' : 'Additional Health Information'}
                </h2>
                <p className={`mb-6 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    {step === 1 ? 'Help us personalize your healthcare experience' : 'Optional but recommended for better care'}
                </p>

                {step === 1 ? (
                    <form onSubmit={handleSubmitEssential} className="space-y-4">
                        {/* Full Name */}
                        <div>
                            <label className={`block text-sm font-medium mb-1.5 ml-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                Full Name <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                name="fullName"
                                value={formData.fullName}
                                onChange={handleChange}
                                className={`w-full px-4 py-3 rounded-full border outline-none transition-all ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-white focus:ring-2 focus:ring-[#1e40af]' : 'border-slate-200 bg-slate-50 text-slate-900 focus:ring-2 focus:ring-[#1e40af]'}`}
                                placeholder="Enter your full name"
                                required
                            />
                        </div>

                        {/* Date of Birth */}
                        <div>
                            <label className={`block text-sm font-medium mb-1.5 ml-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                Date of Birth <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="date"
                                name="dateOfBirth"
                                value={formData.dateOfBirth}
                                onChange={handleChange}
                                className={`w-full px-4 py-3 rounded-full border outline-none transition-all ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-white focus:ring-2 focus:ring-[#1e40af]' : 'border-slate-200 bg-slate-50 text-slate-900 focus:ring-2 focus:ring-[#1e40af]'}`}
                                required
                            />
                        </div>

                        {/* Gender */}
                        <div>
                            <label className={`block text-sm font-medium mb-1.5 ml-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                Gender <span className="text-red-500">*</span>
                            </label>
                            <select
                                name="gender"
                                value={formData.gender}
                                onChange={handleChange}
                                className={`w-full px-4 py-3 rounded-full border outline-none transition-all ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-white focus:ring-2 focus:ring-[#1e40af]' : 'border-slate-200 bg-slate-50 text-slate-900 focus:ring-2 focus:ring-[#1e40af]'}`}
                                required
                            >
                                <option value="">Select Gender</option>
                                {genders.map(g => (
                                    <option key={g} value={g}>{g.charAt(0) + g.slice(1).toLowerCase()}</option>
                                ))}
                            </select>
                        </div>

                        {/* Blood Group */}
                        <div>
                            <label className={`block text-sm font-medium mb-1.5 ml-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                Blood Group <span className="text-red-500">*</span>
                            </label>
                            <select
                                name="bloodGroup"
                                value={formData.bloodGroup}
                                onChange={handleChange}
                                className={`w-full px-4 py-3 rounded-full border outline-none transition-all ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-white focus:ring-2 focus:ring-[#1e40af]' : 'border-slate-200 bg-slate-50 text-slate-900 focus:ring-2 focus:ring-[#1e40af]'}`}
                                required
                            >
                                <option value="">Select Blood Group</option>
                                {bloodGroups.map(bg => (
                                    <option key={bg} value={bg}>{bg}</option>
                                ))}
                            </select>
                        </div>

                        {/* Phone */}
                        <div>
                            <label className={`block text-sm font-medium mb-1.5 ml-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                Phone Number <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="tel"
                                name="phone"
                                value={formData.phone}
                                onChange={handleChange}
                                className={`w-full px-4 py-3 rounded-full border outline-none transition-all ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-white placeholder:text-slate-600 focus:ring-2 focus:ring-[#1e40af]' : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-[#1e40af]'}`}
                                placeholder="+1234567890"
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            className={`w-full py-3 font-semibold rounded-full shadow-lg transition-all transform hover:scale-[1.02] active:scale-[0.98] ${isDarkMode ? 'bg-[#1133a2] hover:bg-[#1133a2]/90 text-white' : 'bg-[#1133a2] text-white'}`}
                        >
                            Continue to Health Details →
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleSubmitAll} className="space-y-4">
                        {/* Height and Weight */}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className={`block text-sm font-medium mb-1.5 ml-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                    Height (cm)
                                </label>
                                <input
                                    type="number"
                                    name="heightCm"
                                    value={formData.heightCm}
                                    onChange={handleChange}
                                    className={`w-full px-4 py-3 rounded-full border outline-none transition-all ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-white placeholder:text-slate-600 focus:ring-2 focus:ring-[#1e40af]' : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-[#1e40af]'}`}
                                    placeholder="170"
                                    min="0"
                                    step="0.1"
                                />
                            </div>
                            <div>
                                <label className={`block text-sm font-medium mb-1.5 ml-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                    Weight (kg)
                                </label>
                                <input
                                    type="number"
                                    name="weightKg"
                                    value={formData.weightKg}
                                    onChange={handleChange}
                                    className={`w-full px-4 py-3 rounded-full border outline-none transition-all ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-white placeholder:text-slate-600 focus:ring-2 focus:ring-[#1e40af]' : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-[#1e40af]'}`}
                                    placeholder="70"
                                    min="0"
                                    step="0.1"
                                />
                            </div>
                        </div>

                        {/* Emergency Contact */}
                        <div>
                            <label className={`block text-sm font-medium mb-1.5 ml-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                Emergency Contact Name
                            </label>
                            <input
                                type="text"
                                name="emergencyContactName"
                                value={formData.emergencyContactName}
                                onChange={handleChange}
                                className={`w-full px-4 py-3 rounded-full border outline-none transition-all ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-white placeholder:text-slate-600 focus:ring-2 focus:ring-[#1e40af]' : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-[#1e40af]'}`}
                                placeholder="Jane Doe"
                            />
                        </div>

                        <div>
                            <label className={`block text-sm font-medium mb-1.5 ml-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                Emergency Contact Phone
                            </label>
                            <input
                                type="tel"
                                name="emergencyContactPhone"
                                value={formData.emergencyContactPhone}
                                onChange={handleChange}
                                className={`w-full px-4 py-3 rounded-full border outline-none transition-all ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-white placeholder:text-slate-600 focus:ring-2 focus:ring-[#1e40af]' : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-[#1e40af]'}`}
                                placeholder="+1234567890"
                            />
                        </div>

                        {/* Known Allergies */}
                        <div>
                            <label className={`block text-sm font-medium mb-1.5 ml-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                Known Allergies
                            </label>
                            <textarea
                                name="knownAllergies"
                                value={formData.knownAllergies}
                                onChange={handleChange}
                                rows="2"
                                className={`w-full px-4 py-3 rounded-2xl border outline-none transition-all resize-none ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-white placeholder:text-slate-600 focus:ring-2 focus:ring-[#1e40af]' : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-[#1e40af]'}`}
                                placeholder="Penicillin, Peanuts, etc."
                            />
                        </div>

                        {/* Chronic Conditions */}
                        <div>
                            <label className={`block text-sm font-medium mb-1.5 ml-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                Chronic Conditions
                            </label>
                            <textarea
                                name="chronicConditions"
                                value={formData.chronicConditions}
                                onChange={handleChange}
                                rows="2"
                                className={`w-full px-4 py-3 rounded-2xl border outline-none transition-all resize-none ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-white placeholder:text-slate-600 focus:ring-2 focus:ring-[#1e40af]' : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-[#1e40af]'}`}
                                placeholder="Diabetes, Hypertension, etc."
                            />
                        </div>

                        {/* Address */}
                        <div>
                            <label className={`block text-sm font-medium mb-1.5 ml-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                Address
                            </label>
                            <textarea
                                name="address"
                                value={formData.address}
                                onChange={handleChange}
                                rows="2"
                                className={`w-full px-4 py-3 rounded-2xl border outline-none transition-all resize-none ${isDarkMode ? 'border-slate-700 bg-[#0B1120] text-white placeholder:text-slate-600 focus:ring-2 focus:ring-[#1e40af]' : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-[#1e40af]'}`}
                                placeholder="123 Main St, City, State, ZIP"
                            />
                        </div>

                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={handleSkipAdditional}
                                className={`flex-1 py-3 font-semibold rounded-full border-2 transition-all ${isDarkMode ? 'border-slate-700 text-slate-300 hover:bg-slate-800' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}
                            >
                                Skip for Now
                            </button>
                            <button
                                type="submit"
                                className={`flex-1 py-3 font-semibold rounded-full shadow-lg transition-all transform hover:scale-[1.02] active:scale-[0.98] ${isDarkMode ? 'bg-[#1133a2] hover:bg-[#1133a2]/90 text-white' : 'bg-[#1133a2] text-white'}`}
                            >
                                Complete Profile ✓
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={() => setStep(1)}
                            className={`w-full text-sm font-medium ${isDarkMode ? 'text-slate-400 hover:text-[#1e40af]' : 'text-slate-500 hover:text-[#1e40af]'}`}
                        >
                            ← Back to Essential Info
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}
