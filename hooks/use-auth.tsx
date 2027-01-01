// Single source of truth: reuse the global AuthContext state.
// This keeps the Navbar and all pages in sync after login/logout/profile update.
export { useAuth } from '@/app/contexts/AuthContext';
