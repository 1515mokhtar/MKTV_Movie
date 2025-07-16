"use client"

import { useAuth } from '@/app/contexts/AuthContext';
import LoginPopup from './LoginPopup';

export default function LoginPopupWrapper() {
  const { showLoginPopup, setShowLoginPopup } = useAuth();
  
  return (
    <LoginPopup 
      isOpen={showLoginPopup} 
      onClose={() => setShowLoginPopup(false)} 
    />
  );
} 