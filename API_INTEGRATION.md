# API Integration Guide

## Overview
This document describes the API integration between the React frontend and Spring Boot backend for the JIVVON EMR application.

## API Endpoints

### Base URL
- **Backend**: `http://localhost:8080`
- **API Base Path**: `/api/v1` (for most endpoints)
- **Auth Path**: `/api/auth` (for authentication endpoints)

### Authentication Endpoints

#### 1. Register (Sign Up)
- **Endpoint**: `POST /api/auth/register`
- **Request Body**:
```json
{
  "fullName": "John Doe",
  "email": "john@example.com",
  "password": "securePassword123"
}
```
- **Response**:
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```
- **Status Codes**:
  - `201 Created`: Registration successful
  - `400 Bad Request`: Email already exists or validation failed

#### 2. Login
- **Endpoint**: `POST /api/auth/login`
- **Request Body**:
```json
{
  "email": "john@example.com",
  "password": "securePassword123"
}
```
- **Response**:
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```
- **Status Codes**:
  - `200 OK`: Login successful
  - `401 Unauthorized`: Invalid credentials

#### 3. Google OAuth (Planned)
- **Endpoint**: `POST /api/auth/google`
- **Request Body**:
```json
{
  "credential": "google_oauth_token",
  "email": "john@example.com",
  "fullName": "John Doe",
  "picture": "https://...",
  "googleId": "1234567890"
}
```
- **Response**: Same as login/register
- **Status**: Currently returns placeholder message

## Frontend Integration

### File Structure
```
frontend/src/
├── services/
│   └── api.js              # Axios instance and API functions
├── context/
│   └── AuthContext.jsx     # Authentication state management
└── pages/
    └── Welcome.jsx         # Login/Register UI
```

### API Service (`api.js`)

The API service uses Axios with:
- **Base URL**: Configured via `VITE_API_URL` environment variable
- **Interceptors**:
  - Request: Adds JWT token to Authorization header
  - Response: Handles 401 errors (redirects to login)

### Authentication Flow

#### Registration Flow
1. User fills form with fullName, email, password
2. Frontend calls `authAPI.register(data)`
3. Backend creates User and Patient records
4. Backend returns JWT tokens
5. Frontend stores token in localStorage
6. Frontend redirects to dashboard

#### Login Flow
1. User enters email and password
2. Frontend calls `authAPI.login(credentials)`
3. Backend validates credentials
4. Backend returns JWT tokens
5. Frontend stores token and redirects to dashboard

#### Authentication Context
The `AuthContext` provides:
- `login(email, password)` - Authenticate user
- `register(data)` - Create new account
- `logout()` - Clear session
- `user` - Current user data
- `patient` - Current patient data
- `isAuthenticated` - Boolean flag
- `loading` - Loading state

## Environment Configuration

### Frontend (`.env`)
```properties
VITE_API_URL=http://localhost:8080
VITE_GOOGLE_CLIENT_ID=YOUR_GOOGLE_CLIENT_ID_HERE
```

### Backend (`application.properties`)
```properties
server.port=8080
jwt.secret=your_secret_key
jwt.access-token-exp=900       # 15 minutes
jwt.refresh-token-exp=604800   # 7 days
```

## Security Configuration

### CORS
The backend allows requests from:
- `http://localhost:5173`
- `http://localhost:5174`
- `http://localhost:3000`
- `http://127.0.0.1:5173`
- `http://127.0.0.1:5174`

### Public Endpoints (No Authentication Required)
- `/api/auth/**` - All authentication endpoints
- `/h2-console/**` - H2 database console
- `/swagger-ui/**` - API documentation

### Protected Endpoints (Authentication Required)
- All other endpoints require valid JWT token in `Authorization: Bearer <token>` header

## JWT Token Management

### Token Storage
- Tokens stored in `localStorage`:
  - `token` - Access token
  - `user` - User data (email, fullName)

### Token Expiration
- **Access Token**: 15 minutes
- **Refresh Token**: 7 days (refresh flow not yet implemented)

### Token Usage
All protected API calls automatically include:
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

## Error Handling

### Frontend
- Network errors caught in try/catch blocks
- Error messages displayed via toast notifications
- 401 errors trigger automatic logout and redirect

### Backend
- Validation errors return `400 Bad Request`
- Authentication failures return `401 Unauthorized`
- Server errors return `500 Internal Server Error`

## Testing the Integration

### 1. Start Backend
```bash
./gradlew bootRun
# or
./gradlew.bat bootRun
```
Backend runs on: `http://localhost:8080`

### 2. Start Frontend
```bash
cd frontend
npm run dev
```
Frontend runs on: `http://localhost:5174`

### 3. Test Registration
1. Navigate to `http://localhost:5174`
2. Click "Continue with Email"
3. Click "Don't have an account? Sign up"
4. Fill in: Full Name, Email, Password
5. Click "Sign up"
6. Should redirect to dashboard with success message

### 4. Test Login
1. Navigate to `http://localhost:5174`
2. Click "Continue with Email"
3. Enter registered email and password
4. Click "Sign in"
5. Should redirect to dashboard

### 5. Test Protected Routes
1. After login, try accessing dashboard
2. Token should be automatically included in requests
3. Logout should clear token and redirect to welcome page

## Common Issues & Solutions

### Issue: CORS Errors
**Solution**: Ensure backend SecurityConfig includes your frontend URL (5174 is now included)

### Issue: 401 Unauthorized on Login
**Solution**: 
- Verify email/password are correct
- Check backend logs for authentication errors
- Ensure user was registered successfully

### Issue: Token Not Included in Requests
**Solution**: 
- Check if token is in localStorage: `localStorage.getItem('token')`
- Verify axios interceptor is configured correctly
- Ensure API calls use the configured axios instance

### Issue: Registration Fails
**Solution**:
- Check if email is already registered
- Verify all required fields (fullName, email, password) are provided
- Check backend validation constraints

## Next Steps

### Planned Enhancements
1. **Google OAuth Integration**
   - Configure Google Cloud Console
   - Add Google Sign-In SDK to frontend
   - Test OAuth flow end-to-end

2. **Apple Sign-In** (Future)
   - Set up Apple Developer account
   - Configure Apple Sign-In
   - Implement frontend/backend integration

3. **Token Refresh Flow**
   - Implement refresh token endpoint
   - Add automatic token refresh logic
   - Handle expired token scenarios

4. **Password Reset**
   - Add "Forgot Password" functionality
   - Email verification flow
   - Password reset endpoint

## API Documentation

For complete API documentation, start the backend and visit:
- **Swagger UI**: `http://localhost:8080/swagger-ui.html` (if enabled)
- **H2 Console**: `http://localhost:8080/h2-console` (JDBC URL: `jdbc:h2:mem:emrdb`)

## Support

For issues or questions about the API integration:
1. Check backend logs: Look for authentication/authorization errors
2. Check browser console: Look for network errors or failed requests
3. Verify environment variables are set correctly
4. Test endpoints directly with Postman/curl before frontend integration
