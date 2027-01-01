// Backend API base URL.
// Local development uses the local Auth API on port 3001.
// Production builds must set NEXT_PUBLIC_API_BASE_URL to the deployed Auth API.

const configuredBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
const isDevelopment = process.env.NODE_ENV === 'development';

const API_BASE_URL = configuredBaseUrl || (isDevelopment ? 'http://localhost:3001' : '');

if (!configuredBaseUrl && !isDevelopment) {
  console.error('NEXT_PUBLIC_API_BASE_URL is not configured for this production build. API calls will fail.');
}

export default API_BASE_URL;
