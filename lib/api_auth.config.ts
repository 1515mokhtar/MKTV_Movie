// Backend API base URL. Default: local Auth API on port 3001.
// Override with NEXT_PUBLIC_API_BASE_URL in .env.local for other environments.

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';

export default API_BASE_URL;
