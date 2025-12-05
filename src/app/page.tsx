'use client';

import { useState, useEffect, useRef } from 'react';
import { Music, Upload, X, Plus, ClipboardList, Search, Play, Trash2, Loader2, Sparkles } from 'lucide-react';
import Image from 'next/image';
import SettingsModal from '@/components/SettingsModal';
import AppHeader from '@/components/AppHeader';
import LoadingOverlay from '@/components/LoadingOverlay';
import { identifySongsFromImages } from '@/lib/gemini';
import { getSpotifyAccessToken, searchTrack, SpotifyTrack } from '@/lib/spotify';
import { createPlaylist, addTracksToPlaylist, getUserProfile } from '@/lib/spotify-user';
import PlaylistSelector from '@/components/PlaylistSelector';


interface StagedSong {
  id: string;
  title: string;
  artist: string;
  explanation?: string;
  spotifyId?: string;
  spotifyTrack?: SpotifyTrack;
  status: 'pending' | 'searching' | 'found' | 'not_found';
}

interface UploadedImage {
  id: string;
  url: string;
  file: File; e
}

export default function Home() {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([]);
  const [stagedSongs, setStagedSongs] = useState<StagedSong[]>([]);
  const [inputMode, setInputMode] = useState<'manual' | 'bulk' | 'ocr'>('ocr');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [playerMode, setPlayerMode] = useState(false);
  const [isAddingToPlaylist, setIsAddingToPlaylist] = useState(false);
  const [showPlaylistSelector, setShowPlaylistSelector] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Input States
  const [manualTitle, setManualTitle] = useState('');
  const [manualArtist, setManualArtist] = useState('');
  const [bulkText, setBulkText] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // API keys are now handled server-side via API Routes.
  // No need to check localStorage or open settings modal.

  // --- Image Handling ---
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(Array.from(e.target.files));
    }
  };

  const handleFiles = (files: File[]) => {
    files.forEach(file => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          setUploadedImages(prev => [...prev, {
            id: Math.random().toString(36).substr(2, 9),
            url: e.target?.result as string,
            file
          }]);
        };
        reader.readAsDataURL(file);
      }
    });
  };

  const removeImage = (id: string) => {
    setUploadedImages(prev => prev.filter(img => img.id !== id));
  };

  // --- Song Management ---
  const addSong = (title: string, artist: string, explanation?: string) => {
    if (!title || !artist) return;
    setStagedSongs(prev => [...prev, {
      id: Math.random().toString(36).substr(2, 9),
      title,
      artist,
      explanation,
      status: 'pending'
    }]);
  };

  const handleManualAdd = () => {
    addSong(manualTitle, manualArtist);
    setManualTitle('');
    setManualArtist('');
  };

  const handleBulkAdd = () => {
    const lines = bulkText.split('\n');
    lines.forEach(line => {
      const parts = line.split('-').map(p => p.trim());
      if (parts.length >= 2) {
        addSong(parts[0], parts.slice(1).join(' - '));
      }
    });
    setBulkText('');
  };

  const handleAnalyzeImages = async () => {
    if (uploadedImages.length === 0) return;
    setIsAnalyzing(true);
    setProgress(0);

    // Simulate progress for AI analysis
    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 90) return prev;
        return prev + Math.random() * 10;
      });
    }, 500);

    try {
      const imagesBase64 = uploadedImages.map(img => img.url);
      const songs = await identifySongsFromImages(imagesBase64);

      clearInterval(progressInterval);
      setProgress(100);

      // Small delay to show 100%
      await new Promise(resolve => setTimeout(resolve, 500));

      songs.forEach(song => addSong(song.title, song.artist, song.explanation));
    } catch (error) {
      console.error("Analysis failed:", error);
      alert("Failed to analyze images. Check API key and console.");
    } finally {
      setIsAnalyzing(false);
      setProgress(0);
      clearInterval(progressInterval);
    }
  };

  const removeSong = (id: string) => {
    setStagedSongs(prev => prev.filter(s => s.id !== id));
  };

  const clearAll = () => {
    if (confirm('Clear all images and tracks?')) {
      setUploadedImages([]);
      setStagedSongs([]);
      setPlayerMode(false);
    }
  };

  // --- Player Generation ---
  const generatePlayer = async () => {
    if (stagedSongs.length === 0) return;
    setIsGenerating(true);
    setProgress(0);

    try {
      const token = await getSpotifyAccessToken();
      const total = stagedSongs.length;
      let completed = 0;

      const updatedSongs = await Promise.all(stagedSongs.map(async (song) => {
        if (song.spotifyId) {
          completed++;
          setProgress((completed / total) * 100);
          return song;
        }

        try {
          const track = await searchTrack(token, `${song.title} ${song.artist}`);
          completed++;
          setProgress((completed / total) * 100);

          return {
            ...song,
            status: track ? 'found' : 'not_found',
            spotifyId: track?.id,
            spotifyTrack: track || undefined
          } as StagedSong;
        } catch (e) {
          completed++;
          setProgress((completed / total) * 100);
          return { ...song, status: 'not_found' } as StagedSong;
        }
      }));

      setStagedSongs(updatedSongs);

      // Small delay to show 100%
      await new Promise(resolve => setTimeout(resolve, 500));

      setPlayerMode(true);
    } catch (error) {
      console.error("Generation failed:", error);
      alert("Failed to generate player. Check API keys.");
    } finally {
      // Artificial delay for debugging/UX
      await new Promise(resolve => setTimeout(resolve, 3000));
      setIsGenerating(false);
      setProgress(0);
    }
  };

  const handleAddToPlaylistClick = async () => {
    const user = await getUserProfile();
    if (!user) {
      alert('Please connect your Spotify account in the header first.');
      return;
    }
    setCurrentUser(user);
    setShowPlaylistSelector(true);
  };

  const handlePlaylistSelected = async (playlistId: string) => {
    setShowPlaylistSelector(false);
    setIsAddingToPlaylist(true);

    try {
      const tracksToAdd = stagedSongs.filter(s => s.spotifyId).map(s => `spotify:track:${s.spotifyId}`);
      if (tracksToAdd.length === 0) {
        alert('No Spotify tracks found to add.');
        return;
      }

      await addTracksToPlaylist(playlistId, tracksToAdd);
      alert('Successfully added tracks to playlist!');
    } catch (error) {
      console.error('Failed to add to playlist:', error);
      alert('Failed to add to playlist. Please try again.');
    } finally {
      setIsAddingToPlaylist(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#0a0e27] text-white relative overflow-x-hidden font-['Inter',sans-serif] selection:bg-violet-500/30">
      {/* Top Navigation Header */}
      {/* Top Navigation Header */}
      <AppHeader onOpenSettings={() => setIsSettingsOpen(true)} />
      {/* Premium Background Effects */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        {/* Animated Gradient Orbs */}
        <div
          className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] bg-gradient-to-r from-indigo-500/30 to-purple-500/30 rounded-full blur-[120px] animate-pulse"
          style={{ animationDuration: '8s' }}
        />
        <div
          className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-gradient-to-r from-violet-500/20 to-fuchsia-500/20 rounded-full blur-[120px] animate-pulse"
          style={{ animationDuration: '10s' }}
        />
        <div
          className="absolute top-[30%] right-[30%] w-[400px] h-[400px] bg-gradient-to-r from-blue-500/15 to-cyan-500/15 rounded-full blur-[100px]"
        />

        {/* Stars Effect */}
        {[...Array(30)].map((_, i) => (
          <div
            key={i}
            className="absolute w-0.5 h-0.5 bg-white rounded-full animate-pulse"
            style={{
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
              animationDuration: `${2 + Math.random() * 2}s`
            }}
          />
        ))}
      </div>

      <div className="w-[95%] lg:w-[60%] mx-auto relative z-10 pt-64 pb-20 px-6">
        {/* Main App Card */}
        <div className="premium-card rounded-[40px] p-8 md:p-12 border border-white/10 shadow-2xl bg-[#0f1729]/40 backdrop-blur-xl">
          {/* Header inside Card */}
          <header className="text-center mb-12 animate-in fade-in slide-in-from-top-8 duration-1000">
            <h1 className="text-5xl md:text-7xl font-black mb-4 tracking-tighter">
              <span className="bg-clip-text text-transparent bg-gradient-to-b from-white via-white to-white/60 neon-text leading-tight">
                Create Your Playlist
              </span>
            </h1>
            <p className="text-lg text-slate-400 font-light max-w-xl mx-auto leading-relaxed">
              Elevate your music experience
            </p>
          </header>

          {playerMode ? (
            // --- Player View ---
            <div className="animate-in fade-in zoom-in-95 duration-700">
              <div className="flex justify-between items-center mb-12">
                <button
                  onClick={() => setPlayerMode(false)}
                  className="group flex items-center gap-3 text-slate-400 hover:text-white transition-all px-6 py-4 rounded-full hover:bg-white/5 border border-white/10 backdrop-blur-md"
                >
                  <X className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                  <span className="font-semibold">Back to Editor</span>
                </button>
                <div className="flex items-center gap-4">
                  <button
                    onClick={handleAddToPlaylistClick}
                    disabled={isAddingToPlaylist}
                    className="px-6 py-3 bg-[#1DB954] hover:bg-[#1ed760] text-black font-bold rounded-full transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isAddingToPlaylist ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Plus className="w-5 h-5" />
                    )}
                    Add to Spotify
                  </button>
                  <div className="text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r from-violet-400 to-blue-400">
                    Your Generated Playlist
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {stagedSongs.filter(s => s.spotifyId).map((song, i) => (
                  <div
                    key={song.id}
                    className="premium-card rounded-[32px] overflow-hidden hover:scale-[1.02] transition-all duration-500"
                    style={{ animationDelay: `${i * 100}ms` }}
                  >
                    <iframe
                      src={`https://open.spotify.com/embed/track/${song.spotifyId}?utm_source=generator&theme=0`}
                      width="100%"
                      height="352"
                      frameBorder="0"
                      allowFullScreen
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                      loading="lazy"
                    />
                    {song.explanation && (
                      <div className="p-6 bg-[#0f1729]/80 backdrop-blur-md border-t border-white/5">
                        <div className="flex items-start gap-3">
                          <Sparkles className="w-5 h-5 text-violet-400 shrink-0 mt-0.5" />
                          <p className="text-sm text-slate-300 leading-relaxed font-light">
                            {song.explanation}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            // --- Editor View ---
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 animate-in fade-in duration-1000 delay-150">

              {/* Left: Image Upload */}
              <div className="relative overflow-hidden group hover:-translate-y-1 transition-all duration-500">
                {/* Glow Effect */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-violet-500/10 rounded-full blur-[80px] -translate-y-1/2 translate-x-1/2 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                {/* Card Header */}
                <div className="flex items-center gap-4 mb-10">
                  <div
                    className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center relative"
                    style={{
                      boxShadow: '0 8px 32px rgba(99,102,241,0.5), 0 0 0 1px rgba(255,255,255,0.1) inset'
                    }}
                  >
                    <div
                      className="absolute inset-[-2px] bg-gradient-to-br from-indigo-600 to-violet-600 rounded-[18px] -z-10 blur-xl opacity-60"
                    />
                    <Upload className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-white">Upload Images</h2>
                    <p className="text-slate-400 text-sm">Screenshots, covers, or tracklists</p>
                  </div>
                </div>

                {/* Upload Zone */}
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="relative border-2 border-dashed border-indigo-500/30 rounded-3xl p-20 text-center cursor-pointer hover:border-indigo-500/60 hover:bg-indigo-500/5 transition-all duration-500 bg-[#0f1729]/40 group/zone"
                >
                  <div className="w-24 h-24 mx-auto mb-7 bg-gradient-to-br from-indigo-500/20 to-violet-500/20 rounded-3xl flex items-center justify-center group-hover/zone:scale-110 transition-transform duration-500 border border-white/5"
                    style={{
                      boxShadow: '0 8px 32px rgba(99,102,241,0.3)'
                    }}
                  >
                    <div
                      className="absolute inset-[-3px] bg-gradient-to-br from-indigo-600 to-violet-600 rounded-[27px] -z-10 blur-lg opacity-40"
                    />
                    <span className="text-5xl">📁</span>
                  </div>
                  <p className="text-xl font-semibold mb-3 text-white group-hover/zone:text-violet-300 transition-colors">
                    Drop your images here
                  </p>
                  <p className="text-slate-400 font-medium">
                    PNG, JPG, WEBP • Multiple files supported
                  </p>
                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="image/*"
                    multiple
                    onChange={handleFileSelect}
                  />
                </div>

                {/* Preview Grid */}
                {uploadedImages.length > 0 && (
                  <div className="mt-8 grid grid-cols-4 gap-5">
                    {uploadedImages.map((img, index) => (
                      <div
                        key={img.id}
                        className="premium-card relative aspect-square rounded-2xl overflow-hidden group/preview transition-all duration-400 hover:scale-105"
                        style={{
                          animation: 'scaleIn 0.5s ease',
                          animationDelay: `${index * 50}ms`
                        }}
                      >
                        <Image
                          src={img.url}
                          alt="Preview"
                          fill
                          className="object-cover transition-transform duration-500 group-hover/preview:scale-110"
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/preview:opacity-100 transition-opacity backdrop-blur-sm flex items-center justify-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              removeImage(img.id);
                            }}
                            className="p-2.5 bg-red-500/90 backdrop-blur-md text-white rounded-xl hover:bg-red-600 transition-all shadow-lg transform hover:scale-110 border border-red-400/30"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Stats */}
                <div className="grid grid-cols-2 gap-6 mt-10">
                  <div className="premium-card rounded-2xl p-8 text-center transition-all duration-400 hover:-translate-y-1.5 relative overflow-hidden">
                    <div
                      className="text-5xl font-black bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-violet-400 mb-3"
                    >
                      {uploadedImages.length}
                    </div>
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-[0.2em]">
                      Images
                    </div>
                  </div>
                  <div className="premium-card rounded-2xl p-8 text-center transition-all duration-400 hover:-translate-y-1.5">
                    <div
                      className="text-5xl font-black bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-cyan-400 mb-3"
                    >
                      {stagedSongs.length}
                    </div>
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-[0.2em]">
                      Tracks
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Track Input */}
              <div className="relative overflow-hidden group hover:-translate-y-1 transition-all duration-500">
                {/* Glow Effect */}
                <div className="absolute top-0 left-0 w-64 h-64 bg-blue-500/10 rounded-full blur-[80px] -translate-y-1/2 -translate-x-1/2 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                {/* Card Header */}
                <div className="flex items-center gap-4 mb-10 relative z-10">
                  <div
                    className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-600 flex items-center justify-center relative"
                    style={{
                      boxShadow: '0 8px 32px rgba(37,99,235,0.5), 0 0 0 1px rgba(255,255,255,0.1) inset'
                    }}
                  >
                    <div
                      className="absolute inset-[-2px] bg-gradient-to-br from-blue-600 to-cyan-600 rounded-[18px] -z-10 blur-xl opacity-60"
                    />
                    <Music className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-white">Add Tracks</h2>
                    <p className="text-slate-400 text-sm">Build your perfect list</p>
                  </div>
                </div>

                {/* Premium Tabs */}
                <div className="flex gap-2 p-2 bg-[#0f1729]/60 rounded-2xl border border-indigo-500/15 mb-8 backdrop-blur-md">
                  {(['ocr', 'manual', 'bulk'] as const).map(mode => (
                    <button
                      key={mode}
                      onClick={() => setInputMode(mode)}
                      className={`flex-1 py-3.5 rounded-xl font-semibold text-sm transition-all duration-300 relative overflow-hidden ${inputMode === mode
                        ? 'text-white'
                        : 'text-slate-500 hover:text-white hover:bg-white/5'
                        }`}
                    >
                      {inputMode === mode && (
                        <>
                          <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-violet-600 rounded-xl"
                            style={{
                              boxShadow: '0 4px 20px rgba(99,102,241,0.5), 0 0 0 1px rgba(255,255,255,0.1) inset'
                            }}
                          />
                          <div
                            className="absolute inset-[-2px] bg-gradient-to-r from-indigo-600 to-violet-600 rounded-[14px] -z-10 blur-md opacity-50"
                          />
                        </>
                      )}
                      <span className="relative z-10">
                        {mode === 'manual' && 'Manual'}
                        {mode === 'bulk' && 'Bulk'}
                        {mode === 'ocr' && 'Auto'}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Input Areas */}
                <div className="relative z-10">
                  {inputMode === 'manual' && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-left-4 duration-500">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Track Name</label>
                        <input
                          type="text"
                          value={manualTitle}
                          onChange={(e) => setManualTitle(e.target.value)}
                          className="w-full bg-[#0f1729]/60 border border-indigo-500/20 rounded-2xl p-5 text-lg text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-[#0f1729]/80 transition-all"
                          placeholder="Enter track name"
                          style={{
                            boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.2)'
                          }}
                          onFocus={(e) => {
                            e.currentTarget.style.boxShadow = '0 0 0 4px rgba(99,102,241,0.15), inset 0 2px 4px rgba(0,0,0,0.2), 0 0 32px rgba(99,102,241,0.2)';
                          }}
                          onBlur={(e) => {
                            e.currentTarget.style.boxShadow = 'inset 0 2px 4px rgba(0,0,0,0.2)';
                          }}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Artist Name</label>
                        <input
                          type="text"
                          value={manualArtist}
                          onChange={(e) => setManualArtist(e.target.value)}
                          className="w-full bg-[#0f1729]/60 border border-indigo-500/20 rounded-2xl p-5 text-lg text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-[#0f1729]/80 transition-all"
                          placeholder="Enter artist name"
                          style={{
                            boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.2)'
                          }}
                          onFocus={(e) => {
                            e.currentTarget.style.boxShadow = '0 0 0 4px rgba(99,102,241,0.15), inset 0 2px 4px rgba(0,0,0,0.2), 0 0 32px rgba(99,102,241,0.2)';
                          }}
                          onBlur={(e) => {
                            e.currentTarget.style.boxShadow = 'inset 0 2px 4px rgba(0,0,0,0.2)';
                          }}
                        />
                      </div>
                      <button
                        onClick={handleManualAdd}
                        className="w-full py-5 bg-gradient-to-r from-indigo-600 to-violet-600 rounded-2xl font-bold text-lg text-white transition-all duration-300 flex items-center justify-center gap-3 group/btn relative overflow-hidden"
                        style={{
                          boxShadow: '0 8px 32px rgba(99,102,241,0.4), 0 0 0 1px rgba(255,255,255,0.1) inset'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateY(-3px)';
                          e.currentTarget.style.boxShadow = '0 16px 48px rgba(99,102,241,0.6), 0 0 0 1px rgba(255,255,255,0.2) inset';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'translateY(0)';
                          e.currentTarget.style.boxShadow = '0 8px 32px rgba(99,102,241,0.4), 0 0 0 1px rgba(255,255,255,0.1) inset';
                        }}
                      >
                        <div className="absolute inset-0 bg-gradient-to-r from-violet-600 to-fuchsia-600 opacity-0 group-hover/btn:opacity-100 transition-opacity duration-300" />
                        <Plus className="w-6 h-6 relative z-10" />
                        <span className="relative z-10">Add Track</span>
                      </button>
                    </div>
                  )}

                  {inputMode === 'bulk' && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-left-4 duration-500">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Track List (Track - Artist per line)</label>
                        <textarea
                          value={bulkText}
                          onChange={(e) => setBulkText(e.target.value)}
                          className="w-full h-40 bg-[#0f1729]/60 border border-indigo-500/20 rounded-2xl p-5 text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-[#0f1729]/80 transition-all font-mono text-sm leading-relaxed resize-none"
                          placeholder={`Snooze - SZA\nvampire - Olivia Rodrigo\nLovin on Me - Jack Harlow`}
                          style={{
                            boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.2)'
                          }}
                          onFocus={(e) => {
                            e.currentTarget.style.boxShadow = '0 0 0 4px rgba(99,102,241,0.15), inset 0 2px 4px rgba(0,0,0,0.2), 0 0 32px rgba(99,102,241,0.2)';
                          }}
                          onBlur={(e) => {
                            e.currentTarget.style.boxShadow = 'inset 0 2px 4px rgba(0,0,0,0.2)';
                          }}
                        />
                      </div>
                      <button
                        onClick={handleBulkAdd}
                        className="w-full py-5 bg-gradient-to-r from-indigo-600 to-violet-600 rounded-2xl font-bold text-lg text-white transition-all duration-300 flex items-center justify-center gap-3 relative overflow-hidden"
                        style={{
                          boxShadow: '0 8px 32px rgba(99,102,241,0.4), 0 0 0 1px rgba(255,255,255,0.1) inset'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateY(-3px)';
                          e.currentTarget.style.boxShadow = '0 16px 48px rgba(99,102,241,0.6), 0 0 0 1px rgba(255,255,255,0.2) inset';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'translateY(0)';
                          e.currentTarget.style.boxShadow = '0 8px 32px rgba(99,102,241,0.4), 0 0 0 1px rgba(255,255,255,0.1) inset';
                        }}
                      >
                        <ClipboardList className="w-6 h-6" />
                        Import All
                      </button>
                    </div>
                  )}

                  {inputMode === 'ocr' && (
                    <div className="space-y-8 animate-in fade-in slide-in-from-left-4 duration-500 text-center py-12">
                      <div className="w-24 h-24 mx-auto bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 rounded-full flex items-center justify-center animate-pulse">
                        <Sparkles className="w-12 h-12 text-violet-400" />
                      </div>
                      <div className="space-y-4">
                        <h3 className="text-2xl font-bold text-white">AI Magic Scan</h3>
                        <p className="text-slate-400 leading-relaxed max-w-md mx-auto">
                          Extract track information from images using OCR
                        </p>
                      </div>
                      <button
                        onClick={handleAnalyzeImages}
                        disabled={isAnalyzing || uploadedImages.length === 0}
                        className="w-full py-6 bg-gradient-to-r from-fuchsia-600 to-violet-600 rounded-2xl font-bold text-xl text-white transition-all duration-300 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed relative overflow-hidden"
                        style={{
                          boxShadow: '0 8px 32px rgba(192,38,211,0.4), 0 0 0 1px rgba(255,255,255,0.1) inset'
                        }}
                        onMouseEnter={(e) => {
                          if (!isAnalyzing && uploadedImages.length > 0) {
                            e.currentTarget.style.transform = 'translateY(-3px)';
                            e.currentTarget.style.boxShadow = '0 16px 48px rgba(192,38,211,0.6), 0 0 0 1px rgba(255,255,255,0.2) inset';
                          }
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'translateY(0)';
                          e.currentTarget.style.boxShadow = '0 8px 32px rgba(192,38,211,0.4), 0 0 0 1px rgba(255,255,255,0.1) inset';
                        }}
                      >
                        {isAnalyzing ? (
                          <Loader2 className="w-6 h-6 animate-spin" />
                        ) : (
                          <Search className="w-6 h-6" />
                        )}
                        {isAnalyzing ? 'Scanning...' : 'Start AI Scan'}
                      </button>
                    </div>
                  )}
                </div>

                {/* Song List */}
                <div className="mt-8 max-h-[400px] overflow-y-auto pr-3 space-y-3 relative z-10 custom-scrollbar">
                  {stagedSongs.length === 0 && (
                    <div className="h-[200px] flex flex-col items-center justify-center text-slate-500 opacity-50">
                      <Music className="w-12 h-12 mb-4" />
                      <p>No tracks added yet</p>
                    </div>
                  )}
                  {stagedSongs.map((song, index) => (
                    <div
                      key={song.id}
                      className="premium-card flex items-center gap-4 p-4 rounded-2xl transition-all duration-300 group/item hover:translate-x-1"
                      style={{
                        animation: 'slideIn 0.5s ease',
                        animationDelay: `${index * 50}ms`
                      }}
                    >
                      <div
                        className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/30 to-violet-500/30 flex items-center justify-center font-bold text-white text-sm"
                        style={{
                          boxShadow: '0 4px 16px rgba(99,102,241,0.3)'
                        }}
                      >
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold truncate text-white group-hover/item:text-violet-200 transition-colors">
                          {song.title}
                        </div>
                        <div className="text-sm text-slate-400 truncate">{song.artist}</div>
                      </div>
                      <button
                        onClick={() => removeSong(song.id)}
                        className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all opacity-0 group-hover/item:opacity-100 transform hover:scale-110 border border-transparent hover:border-red-400/30"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="lg:col-span-2 flex gap-6 mt-6">
                <button
                  onClick={clearAll}
                  className="premium-card flex-1 py-6 rounded-[2rem] font-bold text-lg transition-all duration-300 flex items-center justify-center gap-3 text-slate-400 hover:text-white"
                >
                  <Trash2 className="w-5 h-5" />
                  Clear All
                </button>
                <button
                  onClick={generatePlayer}
                  disabled={isGenerating || stagedSongs.length === 0}
                  className="flex-[2] py-6 bg-gradient-to-r from-indigo-600 via-violet-600 to-blue-600 rounded-[2rem] font-black text-2xl text-white transition-all duration-500 flex items-center justify-center gap-4 disabled:opacity-50 disabled:cursor-not-allowed relative overflow-hidden group/gen"
                  style={{
                    boxShadow: '0 8px 40px rgba(99,102,241,0.4), 0 0 0 1px rgba(255,255,255,0.1) inset'
                  }}
                  onMouseEnter={(e) => {
                    if (!isGenerating && stagedSongs.length > 0) {
                      e.currentTarget.style.transform = 'translateY(-3px)';
                      e.currentTarget.style.boxShadow = '0 16px 60px rgba(99,102,241,0.6), 0 0 0 1px rgba(255,255,255,0.2) inset';
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 8px 40px rgba(99,102,241,0.4), 0 0 0 1px rgba(255,255,255,0.1) inset';
                  }}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/gen:translate-x-full transition-transform duration-1000" />
                  {isGenerating ? (
                    <Loader2 className="w-8 h-8 animate-spin relative z-10" />
                  ) : (
                    <Play className="w-8 h-8 fill-current relative z-10" />
                  )}
                  <span className="relative z-10">
                    {isGenerating ? 'Generating...' : 'Generate Player'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={() => { }}
      />

      <LoadingOverlay
        isVisible={isAnalyzing}
        message="Analyzing your images..."
        progress={progress}
      />
      <LoadingOverlay
        isVisible={isGenerating}
        message="Generating your player..."
        progress={progress}
      />


      {showPlaylistSelector && currentUser && (
        <PlaylistSelector
          userId={currentUser.id}
          onSelect={handlePlaylistSelected}
          onClose={() => setShowPlaylistSelector(false)}
        />
      )}

    </main >
  );
}