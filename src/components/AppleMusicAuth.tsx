'use client';

import { useEffect, useState } from 'react';
import { LogOut, User, Music } from 'lucide-react';

declare global {
  interface Window {
    MusicKit?: any;
  }
}

interface AppleMusicAuthProps {
  onLoginChange?: (isLoggedIn: boolean) => void;
  compact?: boolean;
}

const AppleGlyph = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" className="shrink-0" aria-hidden="true" style={{ width: '16px', height: '16px' }}>
    <path
      fill="white"
      d="M18.71 13.35c-.03-2.08 1.69-3.08 1.77-3.13-0.97-1.41-2.47-1.6-3-1.62-1.27-.13-2.48.74-3.12.74-.65 0-1.64-.72-2.7-.7-1.39.02-2.68.82-3.4 2.07-1.45 2.51-.37 6.23 1.04 8.27.68.98 1.48 2.07 2.53 2.03 1.02-.04 1.4-.65 2.63-.65 1.23 0 1.57.65 2.65.63 1.09-.02 1.78-.99 2.45-1.97.77-1.12 1.09-2.21 1.11-2.26-.02-.01-2.13-.82-2.16-3.4Z"
    />
    <path
      fill="white"
      d="M15.82 6.08c.56-.68.94-1.6.84-2.53-.81.03-1.78.54-2.35 1.22-.52.6-.98 1.56-.86 2.47.9.07 1.81-.46 2.37-1.16Z"
    />
  </svg>
);

const STORAGE_KEY = 'apple_music_user_token';

// Tiny helper to load MusicKit JS only when needed
const loadMusicKitScript = () => {
  return new Promise<void>((resolve, reject) => {
    if (window.MusicKit) return resolve();
    const script = document.createElement('script');
    script.src = 'https://js-cdn.music.apple.com/musickit/v3/musickit.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load MusicKit'));
    document.body.appendChild(script);
  });
};

export default function AppleMusicAuth({ onLoginChange, compact = false }: AppleMusicAuthProps) {
  const [userName, setUserName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem(STORAGE_KEY);
    if (token) {
      setUserName('Apple Music');
      onLoginChange?.(true);
    } else {
      onLoginChange?.(false);
    }
    setLoading(false);
  };

  const handleLogin = async () => {
    const developerToken = process.env.NEXT_PUBLIC_APPLE_DEVELOPER_TOKEN;
    console.log('Developer token exists:', !!developerToken);
    console.log('Token length:', developerToken?.length);
    
    if (!developerToken) {
      alert('Apple Music developer token is missing. Set NEXT_PUBLIC_APPLE_DEVELOPER_TOKEN in .env.local');
      return;
    }

    try {
      console.log('Loading MusicKit script...');
      await loadMusicKitScript();
      console.log('MusicKit loaded, configuring...');
      
      await window.MusicKit.configure({
        developerToken,
        app: { name: 'ScanPlay', build: '1.0.0' }
      });
      
      const music = window.MusicKit.getInstance();
      console.log('MusicKit instance created, authorizing...');
      
      const musicUserToken = await music.authorize();
      console.log('Authorization result:', !!musicUserToken);
      
      if (musicUserToken) {
        localStorage.setItem(STORAGE_KEY, musicUserToken);
        setUserName('Apple Music');
        onLoginChange?.(true);
      }
    } catch (error: any) {
      console.error('Apple Music auth failed:', error);
      console.error('Error details:', error?.message, error?.name);
      alert(`Apple Music authentication failed: ${error?.message || 'Unknown error'}`);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setUserName(null);
    onLoginChange?.(false);
  };

  if (loading) return null;

  if (userName) {
    return (
      <div className="flex items-center gap-2.5 bg-[#fa586a]/15 rounded-full pl-1.5 pr-3 py-1 border border-[#fa586a]/30 backdrop-blur-sm">
        <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center">
          <Music className="w-3.5 h-3.5 text-[#fa586a]" />
        </div>
        <span className="text-xs font-medium text-white/90">{userName}</span>
        <button
          onClick={handleLogout}
          className="ml-1 p-1 hover:bg-white/10 rounded-full transition-colors"
          title="Disconnect"
        >
          <LogOut className="w-3 h-3 text-white/60 hover:text-white" />
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={handleLogin}
      className="w-full aurora-btn justify-center gap-1.5 !py-2 text-xs font-semibold"
      style={{ background: 'linear-gradient(135deg, #ff6b6b, #ff5b8a, #ff7e73)' }}
    >
      <AppleGlyph />
      <span>Apple</span>
    </button>
  );
}
