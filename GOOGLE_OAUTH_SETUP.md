# Google OAuth Setup Guide

## Prerequisites
1. A Google Cloud Console project
2. Google OAuth 2.0 credentials

## Setup Steps

### 1. Create Google Cloud Project
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Google+ API and Google OAuth2 API

### 2. Create OAuth 2.0 Credentials
1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "OAuth 2.0 Client IDs"
3. Choose "Web application" as the application type
4. Add authorized redirect URIs:
   - `http://localhost:3000/api/auth/google/callback` (for development)
   - `https://yourdomain.com/api/auth/google/callback` (for production)
5. Copy the Client ID and Client Secret

### 3. Environment Variables
Add the following to your `.env.local` file:

```env
# Google OAuth Configuration
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/google/callback

# JWT Secret (for token generation)
JWT_SECRET=your_jwt_secret_key_here

# API Base URL
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000
```

### 4. Firebase Configuration
Make sure your Firebase project is configured with the following collections:
- `users` - for storing user data
- `watchlist` - for storing user watchlists

### 5. Testing
1. Start your development server: `npm run dev`
2. Go to the login page
3. Click "Continue with Google"
4. Complete the OAuth flow

## Features Implemented

### ✅ Watchlist Functionality
- **Series page**: Now has working "Add to Watchlist" button
- **Movies page**: Already had working watchlist functionality
- **API Routes**: Created `/api/watchlist/[userId]` and `/api/watchlist/[userId]/[movieId]` routes
- **Firebase Integration**: Stores watchlist data in Firestore

### ✅ Google OAuth Authentication
- **Popup-based OAuth flow**: Secure popup window for Google login
- **User Management**: Automatically creates/updates users in Firebase
- **JWT Tokens**: Generates secure JWT tokens for authentication
- **Profile Data**: Stores Google profile information (name, email, picture)

### ✅ API Routes Created
- `POST /api/auth/google/login` - Initiates Google OAuth flow
- `POST /api/auth/google/callback` - Handles OAuth callback and user creation
- `GET /api/watchlist/[userId]` - Get user's watchlist
- `POST /api/watchlist/[userId]` - Add item to watchlist
- `GET /api/watchlist/[userId]/[movieId]` - Check if item is in watchlist
- `DELETE /api/watchlist/[userId]/[movieId]` - Remove item from watchlist

## Security Features
- JWT token validation
- Secure popup communication
- State parameter for OAuth security
- Token expiration handling
- Automatic logout on token expiry

## User Experience
- Loading states during authentication
- Error handling with user-friendly messages
- Automatic redirect after successful login
- Seamless integration with existing Firebase auth system 

## ✅ **Watchlist Issues Fixed**

### **Series Page (`/series/[id]`)**
- **Converted from server component to client component** to handle user interactions
- **Added complete watchlist functionality** with login popup for unauthenticated users
- **Integrated with Firebase** to store series data in the watchlist
- **Added loading states and error handling**

### **Movies Page (`/movies/[id]`)**
- **Already had working watchlist functionality** - no changes needed
- **Updated watchlist service** to handle both movies and series properly

### **API Routes Created**
- `GET /api/watchlist/[userId]` - Get user's watchlist
- `POST /api/watchlist/[userId]` - Add item to watchlist  
- `GET /api/watchlist/[userId]/[movieId]` - Check if item is in watchlist
- `DELETE /api/watchlist/[userId]/[movieId]` - Remove item from watchlist

## ✅ **Google OAuth Authentication Added**

### **Authentication Flow**
- **Popup-based OAuth** for secure Google login
- **Automatic user creation/update** in Firebase when users sign in with Google
- **JWT token generation** for secure authentication
- **Profile data storage** (name, email, profile picture)

### **API Routes Created**
- `POST /api/auth/google/login` - Initiates Google OAuth flow
- `POST /api/auth/google/callback` - Handles OAuth callback and user creation

### **UI Updates**
- **Enabled Google login button** on the login page
- **Added loading states** during authentication
- **Error handling** with user-friendly messages

## ✅ **Next Steps**

1. **Configure Google OAuth**:
   - Follow the setup guide in `GOOGLE_OAUTH_SETUP.md`
   - Add your Google Client ID and Secret to `.env.local`
   - Set up the JWT secret

2. **Test the functionality**:
   - Start your dev server: `npm run dev`
   - Test watchlist buttons on both series and movies pages
   - Test Google login flow

3. **Environment Variables** needed:
   ```env
   GOOGLE_CLIENT_ID=your_google_client_id
   GOOGLE_CLIENT_SECRET=your_google_client_secret
   JWT_SECRET=your_jwt_secret
   ```

The implementation maintains your existing Firebase authentication system while adding Google OAuth as an additional login option. Users can now add both movies and series to their watchlist, and the data is properly stored in your Firebase database. 