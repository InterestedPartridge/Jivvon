# OAuth2 Login Setup Guide - Google & Apple

## Overview
This guide will help you set up Google and Apple OAuth2 authentication for your JIVVON application.

---

## 🔵 Google OAuth2 Setup

### Step 1: Create Google Cloud Project
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click "Select a project" → "New Project"
3. Name it "JIVVON" and click "Create"

### Step 2: Enable Google+ API
1. In the left sidebar, go to "APIs & Services" → "Library"
2. Search for "Google+ API"
3. Click on it and press "Enable"

### Step 3: Create OAuth2 Credentials
1. Go to "APIs & Services" → "Credentials"
2. Click "Create Credentials" → "OAuth client ID"
3. If prompted, configure the OAuth consent screen:
   - Choose "External" user type
   - Fill in app name: "JIVVON"
   - Add your email as support email
   - Add authorized domains: `localhost`
   - Click "Save and Continue"
   - Skip scopes (or add email, profile, openid)
   - Add test users if needed
   - Click "Save and Continue"

4. Create OAuth Client ID:
   - Application type: **Web application**
   - Name: "JIVVON Web Client"
   - Authorized JavaScript origins:
     - `http://localhost:5174`
     - `http://localhost:8080`
   - Authorized redirect URIs:
     - `http://localhost:8080/login/oauth2/code/google`
   - Click "Create"

5. **Copy the Client ID and Client Secret** - you'll need these!

### Step 4: Update application.properties
```properties
spring.security.oauth2.client.registration.google.client-id=YOUR_GOOGLE_CLIENT_ID_HERE
spring.security.oauth2.client.registration.google.client-secret=YOUR_GOOGLE_CLIENT_SECRET_HERE
```

Replace `YOUR_GOOGLE_CLIENT_ID_HERE` and `YOUR_GOOGLE_CLIENT_SECRET_HERE` with the values from Google Cloud Console.

---

## 🍎 Apple OAuth2 Setup

### Step 1: Create Apple Developer Account
1. You need an **Apple Developer Account** ($99/year)
2. Go to [Apple Developer Portal](https://developer.apple.com/)

### Step 2: Register App ID
1. Go to "Certificates, Identifiers & Profiles"
2. Click "Identifiers" → "+" button
3. Select "App IDs" → Continue
4. Choose "App" → Continue
5. Fill in details:
   - Description: "JIVVON Web App"
   - Bundle ID: `com.JIVVON.web` (or your domain)
   - Check "Sign in with Apple"
6. Click "Continue" → "Register"

### Step 3: Create Service ID
1. Click "Identifiers" → "+" button
2. Select "Services IDs" → Continue
3. Fill in:
   - Description: "JIVVON Sign In"
   - Identifier: `com.JIVVON.web.signin`
   - Check "Sign in with Apple"
4. Click "Configure" next to Sign in with Apple:
   - Primary App ID: Select your App ID from Step 2
   - Web Domain: `localhost` (for development)
   - Return URLs: `http://localhost:8080/login/oauth2/code/apple`
5. Click "Save" → "Continue" → "Register"

### Step 4: Create Private Key
1. Go to "Keys" → "+" button
2. Key Name: "JIVVON Sign In Key"
3. Check "Sign in with Apple"
4. Click "Configure" → Select your Primary App ID
5. Click "Save" → "Continue" → "Register"
6. **Download the .p8 key file** - you can only do this once!
7. Note your **Key ID** (shown at the top)

### Step 5: Generate Client Secret (JWT)
Apple requires a JWT token as the client secret. You need to:

1. Create a script to generate the JWT (or use online tool)
2. The JWT needs:
   - Team ID (found in Apple Developer Account settings)
   - Client ID (Service ID from Step 3)
   - Key ID (from Step 4)
   - Private Key (.p8 file from Step 4)

**Example Python Script** (`generate_apple_secret.py`):
```python
import jwt
import time

# Replace these with your values
TEAM_ID = 'YOUR_TEAM_ID'
CLIENT_ID = 'com.JIVVON.web.signin'
KEY_ID = 'YOUR_KEY_ID'
PRIVATE_KEY_PATH = '/path/to/AuthKey_XXXXX.p8'

# Read private key
with open(PRIVATE_KEY_PATH, 'r') as f:
    private_key = f.read()

# Generate JWT
headers = {
    'kid': KEY_ID,
    'alg': 'ES256'
}

payload = {
    'iss': TEAM_ID,
    'iat': int(time.time()),
    'exp': int(time.time()) + 86400 * 180,  # 180 days
    'aud': 'https://appleid.apple.com',
    'sub': CLIENT_ID
}

client_secret = jwt.encode(payload, private_key, algorithm='ES256', headers=headers)
print(f"Client Secret:\n{client_secret}")
```

Run: `pip install pyjwt cryptography && python generate_apple_secret.py`

### Step 6: Update application.properties
```properties
spring.security.oauth2.client.registration.apple.client-id=com.JIVVON.web.signin
spring.security.oauth2.client.registration.apple.client-secret=YOUR_GENERATED_JWT_HERE
```

Replace with your Service ID and the generated JWT token.

---

## 🧪 Testing

### 1. Start Backend
```bash
./gradlew bootRun
```

### 2. Start Frontend
```bash
cd frontend
npm run dev
```

### 3. Test Google Login
1. Go to `http://localhost:5174/login`
2. Click "Continue with Google"
3. Select your Google account
4. You should be redirected to the dashboard

### 4. Test Apple Login
1. Go to `http://localhost:5174/login`
2. Click "Continue with Apple"
3. Sign in with your Apple ID
4. You should be redirected to the dashboard

---

## 🔒 Production Deployment

### Update Redirect URIs
When deploying to production, update:

1. **Google Cloud Console**:
   - Add production URLs to authorized origins and redirect URIs
   - Example: `https://JIVVON.com` and `https://JIVVON.com/login/oauth2/code/google`

2. **Apple Developer Portal**:
   - Update Service ID with production domain
   - Add production redirect URI: `https://JIVVON.com/login/oauth2/code/apple`

3. **application.properties**:
   ```properties
   spring.security.oauth2.client.registration.google.redirect-uri={baseUrl}/login/oauth2/code/{registrationId}
   spring.security.oauth2.client.registration.apple.redirect-uri={baseUrl}/login/oauth2/code/{registrationId}
   ```

4. **Frontend OAuth2RedirectHandler.jsx**:
   Update the redirect URL from `http://localhost:5174` to your production URL.

5. **Frontend Welcome.jsx**:
   Update OAuth2 URLs from `http://localhost:8080` to your production backend URL.

---

## ⚠️ Troubleshooting

### Google Login Issues
- **Error: redirect_uri_mismatch**
  - Check that redirect URI in Google Console matches exactly: `http://localhost:8080/login/oauth2/code/google`
  
- **Error: invalid_client**
  - Verify client ID and secret in `application.properties`

### Apple Login Issues
- **Error: invalid_client**
  - Regenerate the JWT token (they expire after 180 days)
  - Verify Team ID, Client ID, and Key ID are correct

- **Error: redirect_uri_mismatch**
  - Check Service ID configuration in Apple Developer Portal
  - Ensure redirect URI matches exactly

### General Issues
- Clear browser cookies and localStorage
- Check backend logs: `logging.level.org.springframework.security=DEBUG`
- Verify CORS configuration allows your frontend origin

---

## 📝 Security Notes

1. **Never commit credentials** to Git:
   - Add `application-local.properties` to `.gitignore`
   - Use environment variables in production

2. **JWT Token Expiry**:
   - Apple client secret (JWT) expires after 180 days
   - Set a reminder to regenerate it

3. **User Data**:
   - OAuth2 users are created with empty passwords
   - Email is the primary identifier
   - Consider adding email verification

4. **Rate Limiting**:
   - Implement rate limiting for OAuth2 endpoints
   - Monitor for suspicious login attempts

---

## 🎉 Done!

You now have Google and Apple OAuth2 authentication set up for JIVVON! Users can sign in with their Google or Apple accounts, and new users will automatically get a patient profile created.

## Files Modified/Created:
- ✅ `build.gradle` - Added OAuth2 dependency
- ✅ `SecurityConfig.java` - Added OAuth2 configuration
- ✅ `OAuth2LoginSuccessHandler.java` - Handles successful OAuth2 login
- ✅ `application.properties` - OAuth2 provider settings
- ✅ `Welcome.jsx` - OAuth2 login buttons
- ✅ `OAuth2RedirectHandler.jsx` - Handles OAuth2 callback
- ✅ `App.jsx` - Added OAuth2 redirect route
