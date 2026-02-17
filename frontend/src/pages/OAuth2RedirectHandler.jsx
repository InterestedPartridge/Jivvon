import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

function OAuth2RedirectHandler() {
  const navigate = useNavigate();
  const [error, setError] = useState(null);

  useEffect(() => {
    const handleOAuth2Redirect = async () => {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const token = urlParams.get('token');
        const email = urlParams.get('email');
        const name = urlParams.get('name');
        const profileCompleted = urlParams.get('profileCompleted') === 'true';
        const urlError = urlParams.get('error');

        if (urlError) {
          setError('OAuth2 login failed: ' + urlError);
          setTimeout(() => navigate('/welcome'), 2000);
          return;
        }

        if (token && email) {
          // Store token and user info - decode name properly
          localStorage.setItem('token', token);
          // Decode the name in case it contains special characters from URL
          const decodedName = name ? decodeURIComponent(name) : null;
          localStorage.setItem('user', JSON.stringify({ 
            email, 
            fullName: decodedName 
          }));
          
          console.log('✅ OAuth2 login successful, name:', decodedName);
          
          // Redirect based on profile completion
          if (profileCompleted) {
            console.log('Profile completed, redirecting to dashboard...');
            window.location.href = '/dashboard';
          } else {
            console.log('Profile not completed, redirecting to profile completion...');
            window.location.href = '/profile/complete';
          }
        } else {
          setError('OAuth2 login failed. Missing credentials.');
          setTimeout(() => navigate('/welcome'), 2000);
        }
      } catch (err) {
        console.error('OAuth2 redirect error:', err);
        setError('Failed to complete login. Please try again.');
        setTimeout(() => navigate('/welcome'), 2000);
      }
    };

    handleOAuth2Redirect();
  }, [navigate]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 via-white to-red-50">
        <div className="text-center p-8 bg-white rounded-2xl shadow-lg max-w-md">
          <div className="text-red-500 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Login Failed</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <p className="text-sm text-gray-500">Redirecting to login page...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#1133a2]/10 via-white to-[#1133a2]/10">
      <div className="text-center">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#1133a2] mb-4"></div>
        <p className="text-gray-600 font-semibold">Completing sign in...</p>
        <p className="text-sm text-gray-500 mt-2">Please wait...</p>
      </div>
    </div>
  );
}

export default OAuth2RedirectHandler;
