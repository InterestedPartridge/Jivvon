# Phone Authentication Setup Guide

## Overview

JIVVON now supports phone/OTP-based authentication as an alternative to email/password and Google OAuth2. This guide explains how the system works and how to test it.

## Features

✅ **Passwordless Authentication**: Users can log in using just their phone number and a one-time password (OTP)  
✅ **Automatic User Creation**: New users are automatically created when they verify their first OTP  
✅ **Patient Profile Creation**: A patient profile is automatically created for new phone users  
✅ **Security Features**: 
- 6-digit OTP codes
- 5-minute expiry time
- Maximum 3 verification attempts
- E.164 phone number format validation

## How It Works

### 1. User Flow

1. **Phone Number Entry**: User enters phone number with country code (e.g., `+918349193889`)
2. **OTP Generation**: System generates a 6-digit OTP and stores it in database
3. **OTP Delivery**: In development mode, OTP is logged to console. In production, it's sent via Twilio SMS
4. **OTP Verification**: User enters the 6-digit code
5. **Authentication**: System verifies OTP, creates/retrieves user, generates JWT token
6. **Dashboard Access**: User is redirected to dashboard with valid JWT token

### 2. Backend Components

#### Entities

- **OtpVerification**: Stores OTP codes with expiry time and attempt counter
  - `phoneNumber`: User's phone number (E.164 format)
  - `otp`: 6-digit code
  - `expiryTime`: When the OTP expires (5 minutes from creation)
  - `attemptCount`: Number of verification attempts (max 3)
  - `verified`: Whether OTP has been successfully verified

- **User**: Extended to support phone authentication
  - `phoneNumber`: Unique phone number field
  - `email`: Made nullable to support phone-only users
  - `authProvider`: Can be "LOCAL", "GOOGLE", or "PHONE"

#### Services

- **PhoneAuthService**: Core business logic
  - `sendOtp(phoneNumber)`: Generates and sends OTP
  - `verifyOtpAndLogin(phoneNumber, otp, fullName)`: Verifies OTP and creates/returns user
  - `generateOtp()`: SecureRandom 6-digit generation
  - `isValidPhoneNumber()`: E.164 format validation

- **SmsService**: SMS delivery
  - **CONSOLE mode** (development): Logs OTP to console
  - **TWILIO mode** (production): Sends SMS via Twilio API

#### Endpoints

```
POST /auth/phone/send-otp
Body: { "phoneNumber": "+1234567890" }
Response: { "message": "OTP sent successfully" }

POST /auth/phone/verify-otp
Body: { "phoneNumber": "+1234567890", "otp": "123456", "fullName": "John Doe" }
Response: { 
    "accessToken": "jwt-token-here",
    "email": null,
    "phoneNumber": "+1234567890",
    "fullName": "John Doe"
}
```

## Testing Phone Authentication

### Development Mode Testing

The system is currently configured in **CONSOLE mode**, which means OTPs are logged to the console instead of being sent via SMS. This is perfect for testing without incurring SMS costs.

#### Step 1: Start the Backend

```bash
cd c:\NewFolder
.\gradlew.bat bootRun
```

The backend will start on `http://localhost:8080`

#### Step 2: Start the Frontend

Open a new terminal:
```bash
cd c:\NewFolder\frontend
npm run dev
```

The frontend will start on `http://localhost:5174`

#### Step 3: Test Phone Login

1. Open browser to `http://localhost:5174`
2. Click **"Continue with Phone"** button
3. Enter a phone number with country code: `+918349193889` (or any valid E.164 format)
4. Click **"Send OTP"**
5. Check the **backend console** for the OTP code:
   ```
   ==========================================
     OTP CODE: 845996 
     Phone: +918349193889
     Valid for 5 minutes
   ==========================================
   ```
6. Enter the OTP code from the console into the verification form
7. Click **"Verify OTP"**
8. You'll be redirected to the dashboard!

### Test Cases to Verify

1. **New User Registration via Phone**
   - Enter a new phone number
   - Verify OTP
   - Check that user and patient profile are created

2. **Existing User Login**
   - Use the same phone number again
   - Verify OTP
   - Check that you're logged into the same account

3. **OTP Expiry**
   - Send an OTP
   - Wait 5 minutes
   - Try to verify - should get error message

4. **Wrong OTP - Attempt Limit**
   - Send an OTP
   - Enter wrong code 3 times
   - Should be blocked after 3 attempts

5. **Resend OTP**
   - Send an OTP
   - Click "Resend OTP" (after timer expires)
   - Old OTP should be invalid, new one should work

6. **Invalid Phone Format**
   - Try entering phone without + (e.g., `918349193889`)
   - Should get validation error
   - Try short number (e.g., `+123`)
   - Should get validation error

## Production Setup (Twilio SMS)

When you're ready to deploy to production, you'll need to configure Twilio for actual SMS delivery.

### Step 1: Get Twilio Credentials

1. Sign up at [https://www.twilio.com/](https://www.twilio.com/)
2. Get your Account SID and Auth Token from the console
3. Purchase a Twilio phone number for sending SMS

### Step 2: Update application.properties

```properties
# SMS Configuration - Production Mode
sms.provider=TWILIO

# Twilio Configuration
twilio.account.sid=your-account-sid-here
twilio.auth.token=your-auth-token-here
twilio.phone.number=+1234567890
```

### Step 3: Uncomment Twilio Code in SmsService

In `src/main/java/com/JIVVON/JIVVON/service/SmsService.java`, uncomment the Twilio integration code:

```java
// Uncomment for production Twilio integration:
Twilio.init(accountSid, authToken);
Message message = Message.creator(
    new PhoneNumber(phoneNumber),
    new PhoneNumber(twilioPhoneNumber),
    "Your JIVVON verification code is: " + otp + ". Valid for 5 minutes."
).create();
```

### Step 4: Test in Production

Deploy your application and test with real phone numbers. SMS messages will be sent to actual phones!

## Configuration Options

### OTP Settings (application.properties)

```properties
# OTP expiry time in minutes
otp.expiry-minutes=5

# OTP length (number of digits)
otp.length=6
```

### SMS Provider Selection

```properties
# Options: CONSOLE (development) or TWILIO (production)
sms.provider=CONSOLE
```

## Phone Number Format

The system validates phone numbers using the **E.164 international format**:

- Must start with `+`
- Followed by country code (1-3 digits)
- Followed by subscriber number
- Total length: 10-15 digits after the `+`

**Examples:**
- ✅ `+14155552671` (US)
- ✅ `+918349193889` (India)
- ✅ `+442071838750` (UK)
- ❌ `4155552671` (missing +)
- ❌ `+1-415-555-2671` (contains hyphens)
- ❌ `+1 (415) 555-2671` (contains spaces and parentheses)

## Security Considerations

1. **OTP Storage**: OTPs are stored hashed in the database (via BCrypt in User entity)
2. **Attempt Limiting**: Maximum 3 verification attempts per OTP
3. **Time-based Expiry**: OTPs expire after 5 minutes
4. **One-time Use**: OTPs are marked as verified and cannot be reused
5. **Phone Uniqueness**: Each phone number can only be associated with one user account

## Troubleshooting

### OTP Not Showing in Console

**Problem**: After clicking "Send OTP", no OTP appears in backend console.

**Solution**: 
- Check that `sms.provider=CONSOLE` in application.properties
- Verify backend is running and logs are visible
- Check for errors in the backend console

### "Invalid OTP" Error

**Problem**: Entering the correct OTP shows "Invalid OTP" error.

**Possible Causes**:
1. OTP expired (5 minutes passed)
2. Already used 3 attempts
3. Typo in OTP entry
4. Backend restarted (in-memory database cleared)

**Solution**: Click "Resend OTP" and try again with new code.

### Phone Number Validation Error

**Problem**: "Please enter a valid phone number" error.

**Solution**: 
- Ensure phone number starts with `+`
- Include country code (e.g., `+1` for US, `+91` for India)
- Remove spaces, hyphens, parentheses
- Use format: `+[country code][number]`

### User Created but Can't Login

**Problem**: First OTP verification worked, but subsequent logins fail.

**Solution**: This is a database issue. Since we're using H2 in-memory database, data is lost on restart. In production with PostgreSQL/MySQL, users persist across restarts.

## Cost Considerations

### Development Mode (CONSOLE)
- **Cost**: $0
- **Use Case**: Testing and development
- **Limitation**: OTPs only visible in server logs

### Production Mode (Twilio)
- **Cost**: ~$0.0075 per SMS (varies by country)
- **Use Case**: Production deployment
- **Example**: 1,000 OTPs = ~$7.50

## Comparison with Other Auth Methods

| Feature | Email/Password | Google OAuth2 | Phone/OTP |
|---------|---------------|---------------|-----------|
| **Setup Cost** | $0 | $0 | $0 (dev), ~$0.0075/user (prod) |
| **User Friction** | High (password) | Low (single click) | Low (OTP) |
| **Security** | Password-based | OAuth2 | Time-based OTP |
| **Privacy** | Email required | Google account | Just phone |
| **Offline Support** | Yes | No | No |

## Next Steps

1. ✅ **Test phone authentication in development** (CONSOLE mode)
2. ⏳ **Deploy to production** with Twilio integration
3. ⏳ **Monitor SMS costs** and optimize if needed
4. ⏳ **Add phone number verification** for existing email users
5. ⏳ **Implement "Remember me"** for phone users
6. ⏳ **Add SMS notification settings** for dose reminders

## API Reference

### Send OTP

```http
POST /auth/phone/send-otp
Content-Type: application/json

{
  "phoneNumber": "+918349193889"
}
```

**Response**:
```json
{
  "message": "OTP sent successfully"
}
```

### Verify OTP

```http
POST /auth/phone/verify-otp
Content-Type: application/json

{
  "phoneNumber": "+918349193889",
  "otp": "123456",
  "fullName": "John Doe"  // Optional, for new users
}
```

**Response**:
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": null,
  "email": null,
  "phoneNumber": "+918349193889",
  "fullName": "John Doe"
}
```

## Support

For issues or questions:
1. Check this documentation
2. Review backend console logs
3. Check browser console for frontend errors
4. Verify application.properties configuration
