// Backend API base URL.
// Local development uses the local Auth API on port 3001.
// Production uses NEXT_PUBLIC_API_BASE_URL, or the deployed Auth API as default.

const PRODUCTION_API_BASE_URL = 'https://api-authntification.vercel.app';

const configuredBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
const isDevelopment = process.env.NODE_ENV === 'development';

const API_BASE_URL = configuredBaseUrl || (isDevelopment ? 'http://localhost:3001' : PRODUCTION_API_BASE_URL);

export default API_BASE_URL;
