'use client';

import { useState, useEffect, useRef } from 'react';
import { Music, Upload, X, Plus, ClipboardList, Search, Play, Trash2, Loader2, Sparkles, ArrowUpRight, ArrowLeft } from 'lucide-react';
import Image from 'next/image';
import SettingsModal, { SettingsButton } from '@/components/SettingsModal';
import LoadingOverlay from '@/components/LoadingOverlay';
import SpotifyAuth from '@/components/SpotifyAuth';
import { identifySongsFromImages } from '@/lib/gemini';
import { getSpotifyAccessToken, getArtist, searchArtist, searchTrack, SpotifyTrack } from '@/lib/spotify';
import { createPlaylist, addTracksToPlaylist, getUserProfile, getValidAccessToken } from '@/lib/spotify-user';
import { playTrack } from '@/lib/spotify-player';
import { analytics } from '@/lib/analytics';
import PlaylistSelector from '@/components/PlaylistSelector';


interface StagedSong {
  id: string;
  title: string;
  artist: string;
  explanation?: string;
  spotifyId?: string;
  spotifyTrack?: SpotifyTrack;
  genre?: string;
  status: 'pending' | 'searching' | 'found' | 'not_found';
}

interface UploadedImage {
  id: string;
  url: string;
  file: File;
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
  const [selectedTrackUri, setSelectedTrackUri] = useState<string | null>(null);

  // Load staged songs from localStorage on mount
  useEffect(() => {
    const savedSongs = localStorage.getItem('digdig_staged_songs');
    if (savedSongs) {
      try {
        const parsed = JSON.parse(savedSongs);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setStagedSongs(parsed);
          // If we have songs with Spotify IDs, we might want to show the player mode
          const hasSpotifyIds = parsed.some(s => s.spotifyId);
          if (hasSpotifyIds) {
            setPlayerMode(true);
          }
        }
      } catch (e) {
        console.error('Failed to parse saved songs:', e);
      }
    }
  }, []);

  // Save staged songs to localStorage whenever they change
  useEffect(() => {
    if (stagedSongs.length > 0) {
      localStorage.setItem('digdig_staged_songs', JSON.stringify(stagedSongs));
    } else {
      localStorage.removeItem('digdig_staged_songs');
    }
  }, [stagedSongs]);

  const handleAddToPlaylist = async (trackUri: string) => {
    const token = await getValidAccessToken();

    if (!token) {
      // Trigger login flow
      const width = 450;
      const height = 730;
      const left = window.screen.width / 2 - width / 2;
      const top = window.screen.height / 2 - height / 2;

      window.open(
        '/api/spotify/login',
        'Spotify Login',
        `width=${width},height=${height},left=${left},top=${top}`
      );
      return;
    }

    // Fetch user profile
    const profile = await getUserProfile();

    if (!profile) {
      alert('Failed to load user profile. Please try logging in again.');
      return;
    }

    setCurrentUser(profile);
    setSelectedTrackUri(trackUri);
    setTimeout(() => {
      setShowPlaylistSelector(true);
    }, 0);
  };

  const onPlaylistSelected = async (playlistId: string) => {
    if (!selectedTrackUri) return;

    try {
      await addTracksToPlaylist(playlistId, [selectedTrackUri]);
      // Track add to playlist
      analytics.addToPlaylist(1);
      alert('Successfully added to playlist!');
      setShowPlaylistSelector(false);
      setSelectedTrackUri(null);
    } catch (error) {
      console.error('Failed to add to playlist:', error);
      alert('Failed to add to playlist. Please try again.');
    }
  };

  // Input States
  const [manualTitle, setManualTitle] = useState('');
  const [manualArtist, setManualArtist] = useState('');
  const [bulkText, setBulkText] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // API keys are now handled server-side via API Routes.
  // No need to check localStorage or open settings modal.

  // --- Image Handling ---
  // --- Test Data Loader ---
  const loadTestData = () => {
    const testSongs: StagedSong[] = [
      {
        id: 'test-1',
        title: 'Shape of You',
        artist: 'Ed Sheeran',
        explanation: 'A pop hit with a catchy marimba hook.',
        spotifyId: '7qiZfU4dY1lWllzX7mPBI3',
        status: 'found',
        genre: 'Pop'
      },
      {
        id: 'test-2',
        title: 'Blinding Lights',
        artist: 'The Weeknd',
        explanation: 'Synth-pop track with 80s vibes.',
        spotifyId: '0VjIjW4GlUZAMYd2vXMi3b',
        status: 'found',
        genre: 'Synth-pop'
      },
      {
        id: 'test-3',
        title: 'IDOL',
        artist: 'YOASOBI',
        explanation: 'Hit song from Oshi no Ko.',
        spotifyId: '7r2C2qD0d6C6j6H9r1w9q5',
        status: 'found',
        genre: 'J-Pop'
      }
    ];
    setStagedSongs(testSongs);
    setPlayerMode(true);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(Array.from(e.target.files));
    }
  };

  const handleFiles = (files: File[]) => {
    const imageFiles = files.filter(file => file.type.startsWith('image/'));
    if (imageFiles.length > 0) {
      analytics.imageUpload(imageFiles.length);
    }
    imageFiles.forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        setUploadedImages(prev => [...prev, {
          id: Math.random().toString(36).substr(2, 9),
          url: e.target?.result as string,
          file
        }]);
      };
      reader.readAsDataURL(file);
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

    // Track scan start
    analytics.scanStart(uploadedImages.length);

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

      // Get token for Spotify search
      const token = await getSpotifyAccessToken();

      // Search for each song on Spotify immediately
      const songsWithSpotify = await Promise.all(songs.map(async (song) => {
        try {
          const track = await searchTrack(token, `${song.title} ${song.artist}`);

          let genre: string | undefined;
          if (track?.artists?.[0]) {
            const primaryArtist = track.artists[0];
            try {
              const artistById = primaryArtist.id ? await getArtist(token, primaryArtist.id) : null;
              const artistBySearch = !artistById && primaryArtist.name ? await searchArtist(token, primaryArtist.name) : null;
              const artist = artistById || artistBySearch;
              if (artist?.genres?.length) {
                genre = artist.genres.slice(0, 2).join(' / ');
              }
            } catch (e) {
              console.warn('Genre fetch failed', e);
            }
          }

          return {
            id: Math.random().toString(36).substr(2, 9),
            title: song.title,
            artist: song.artist,
            explanation: song.explanation,
            status: track ? 'found' : 'not_found',
            spotifyId: track?.id,
            spotifyTrack: track || undefined,
            genre
          } as StagedSong;
        } catch (e) {
          console.error(`Failed to search for ${song.title}`, e);
          return {
            id: Math.random().toString(36).substr(2, 9),
            title: song.title,
            artist: song.artist,
            explanation: song.explanation,
            status: 'not_found'
          } as StagedSong;
        }
      }));

      clearInterval(progressInterval);
      setProgress(100);

      // Small delay to show 100%
      await new Promise(resolve => setTimeout(resolve, 500));

      // Track scan complete with song count
      analytics.scanComplete(songsWithSpotify.filter(s => s.spotifyId).length);

      setStagedSongs(prev => [...prev, ...songsWithSpotify]);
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
    // Track Get Started click
    analytics.getStarted(stagedSongs.filter(s => s.spotifyId).length);
    // Since we already fetched Spotify data, we can just switch mode
    setPlayerMode(true);
  };

  const handleAddToPlaylistClick = async () => {
    console.log('handleAddToPlaylistClick called');

    // First check if we have a valid token
    const token = await getValidAccessToken();
    console.log('Token status:', token ? 'exists' : 'missing');

    if (!token) {
      // Open login in popup
      const width = 450;
      const height = 730;
      const left = window.screen.width / 2 - width / 2;
      const top = window.screen.height / 2 - height / 2;

      window.open(
        '/api/spotify/login',
        'Spotify Login',
        `width=${width},height=${height},left=${left},top=${top}`
      );
      return;
    }

    // Get user profile
    const user = await getUserProfile();
    console.log('User profile:', user?.display_name || 'null');

    if (!user) {
      alert('Failed to get user profile. Please try again.');
      return;
    }

    setCurrentUser(user);
    setShowPlaylistSelector(true);
    console.log('Showing playlist selector');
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

  const handlePlayTrack = async (trackUri: string) => {
    try {
      const token = await getValidAccessToken();
      if (!token) {
        alert('Please login to Spotify first');
        return;
      }
      await playTrack(trackUri, token);
    } catch (error) {
      console.error('Failed to play track:', error);
      alert('Failed to play track. Make sure you have Spotify Premium.');
    }
  };

  return (
    <>
      <main className="min-h-screen bg-[#0a0e27] text-white relative overflow-x-hidden font-['Inter',sans-serif] selection:bg-violet-500/30 flex items-center justify-center py-6 px-0">
        {/* Premium Background Effects */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden">
          {/* Animated Gradient Orbs */}
          <div
            className="absolute top-[20%] left-[30%] w-[400px] h-[400px] bg-gradient-to-r from-violet-500/10 to-fuchsia-500/10 rounded-full blur-[100px] animate-pulse"
            style={{ animationDuration: '8s' }}
          />
          <div
            className="absolute bottom-[20%] right-[30%] w-[350px] h-[350px] bg-gradient-to-r from-blue-500/8 to-purple-500/8 rounded-full blur-[100px] animate-pulse"
            style={{ animationDuration: '10s' }}
          />
        </div>


        {/* Main Container - FIXED 400px width */}
        <div className="relative z-10" style={{ width: '100%', maxWidth: '400px', margin: '0 auto' }}>
          <div className="space-y-0">

            {playerMode ? (
              // --- Player View ---
              <div className="animate-in fade-in zoom-in-95 duration-700">
                <div className="flex justify-between items-center mb-12">
                  <button
                    onClick={() => setPlayerMode(false)}
                    className="aurora-btn aurora-btn-ghost px-4 py-3 text-sm"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div className="flex items-center gap-4">
                    <button
                      onClick={handleAddToPlaylistClick}
                      disabled={isAddingToPlaylist}
                      className="aurora-btn aurora-btn-success px-6 py-3 text-sm font-semibold"
                    >
                      {isAddingToPlaylist ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Plus className="w-4 h-4" />
                      )}
                      <span>Add to Spotify</span>
                      {!isAddingToPlaylist && <ArrowUpRight className="w-4 h-4" />}
                    </button>
                    <div className="text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r from-violet-400 to-blue-400">
                      Your Generated Playlist
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {stagedSongs.filter(s => s.spotifyId).map((song, i) => {
                    const coverUrl = song.spotifyTrack?.album?.images?.[0]?.url;
                    const spotifyLink = song.spotifyTrack?.external_urls?.spotify;

                    return (
                      <div
                        key={song.id}
                        className="shazam-card"
                        style={{ animationDelay: `${i * 100}ms`, backgroundImage: coverUrl ? `url(${coverUrl})` : undefined }}
                      >
                        <div className="shazam-card__overlay" />
                        <div className="shazam-card__content">
                          {/* Spotify Player or Default Header */}
                          {song.spotifyId ? (
                            <div className="z-20 relative">
                              <iframe
                                src={`https://open.spotify.com/embed/track/${song.spotifyId}?utm_source=generator&theme=0`}
                                width="100%"
                                height="152"
                                frameBorder="0"
                                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                                loading="lazy"
                                className="rounded-xl shadow-lg"
                              />
                            </div>
                          ) : (
                            <div className="shazam-card__header">
                              <div className="shazam-card__meta">
                                <div className="shazam-card__cover">
                                  {coverUrl && (
                                    <Image src={coverUrl} alt={song.title} fill sizes="96px" className="object-cover" />
                                  )}
                                </div>
                                <div>
                                  <div className="shazam-card__title">{song.title}</div>
                                  <div className="shazam-card__artist">{song.artist}</div>
                                </div>
                              </div>
                              {/* Play button for non-Spotify tracks (if any) */}
                              <button
                                className="shazam-card__play"
                                aria-label="Play track"
                                onClick={() => alert('No Spotify preview available')}
                              >
                                <Play className="w-5 h-5" />
                              </button>
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-2">
                            {song.genre && (
                              <div className="shazam-card__pill">{song.genre}</div>
                            )}
                            {song.spotifyId && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleAddToPlaylist(`spotify:track:${song.spotifyId}`);
                                }}
                                className="shazam-card__pill bg-white/10 hover:bg-white/20 transition-colors flex items-center gap-1.5"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add to Playlist</span>
                              </button>
                            )}
                          </div>

                          {song.explanation && (
                            <p className="shazam-card__text">{song.explanation}</p>
                          )}

                          {spotifyLink && (
                            <div className="shazam-card__footer">
                              <div className="shazam-card__badge">Spotify</div>
                              <a href={spotifyLink} target="_blank" rel="noreferrer" className="shazam-card__link">
                                Open in Spotify
                                <ArrowUpRight className="w-4 h-4" />
                              </a>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              // --- Editor View ---
              <div className="space-y-4 animate-in fade-in duration-700">

                {/* Image Upload Section - as a card */}
                <div className="aurora-card rounded-xl p-4">
                  {/* Card Header */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Upload className="w-4 h-4 text-slate-400" />
                      <h2 className="text-sm font-medium text-white">Upload Images</h2>
                    </div>
                    <SettingsButton onClick={() => setIsSettingsOpen(true)} />
                  </div>

                  {/* Upload Zone - simplified */}
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="text-center cursor-pointer py-6 group/zone"
                  >
                    <div className="w-12 h-12 mx-auto mb-3 section-icon-lg group-hover/zone:scale-110 transition-transform duration-300">
                      <div className="section-icon-inner-lg">
                        <Upload className="w-5 h-5 text-white" />
                      </div>
                    </div>
                    <p className="text-sm font-medium mb-1 text-white/70 group-hover/zone:text-white/90 transition-colors">
                      Drop your images here
                    </p>
                    <p className="text-slate-500 text-xs">
                      PNG, JPG, WEBP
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
                    <div className="mt-4 grid grid-cols-4 gap-2">
                      {uploadedImages.map((img, index) => (
                        <div
                          key={img.id}
                          className="relative aspect-square rounded-lg overflow-hidden group/preview transition-all duration-300 hover:scale-105 border border-white/10"
                          style={{
                            animation: 'scaleIn 0.3s ease',
                            animationDelay: `${index * 30}ms`
                          }}
                        >
                          <Image
                            src={img.url}
                            alt="Preview"
                            fill
                            className="object-cover"
                          />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/preview:opacity-100 transition-opacity backdrop-blur-sm flex items-center justify-center">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                removeImage(img.id);
                              }}
                              className="icon-circle-btn icon-circle-btn-danger"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Stats - compact button style */}
                  <div className="flex gap-2 mt-4">
                    <div className="aurora-btn aurora-btn-ghost px-4 py-2 flex-1 justify-center">
                      <span className="font-bold text-violet-300">{uploadedImages.length}</span>
                      <span className="text-[10px] text-slate-500 uppercase">Images</span>
                    </div>
                    <div className="aurora-btn aurora-btn-ghost px-4 py-2 flex-1 justify-center">
                      <span className="font-bold text-cyan-300">{stagedSongs.length}</span>
                      <span className="text-[10px] text-slate-500 uppercase">Tracks</span>
                    </div>
                  </div>
                </div>

                {/* Add Tracks Section - as a card */}
                <div className="aurora-card rounded-xl p-4 relative overflow-hidden">
                  {/* Card Header */}
                  <div className="flex items-center gap-2 mb-3 relative z-10">
                    <Music className="w-4 h-4 text-slate-400" />
                    <h2 className="text-sm font-medium text-white">Add Tracks</h2>
                  </div>

                  {/* Premium Tabs */}
                  <div className="aurora-tab-container mb-4">
                    {(['ocr', 'manual', 'bulk'] as const).map(mode => (
                      <button
                        key={mode}
                        onClick={() => setInputMode(mode)}
                        className={`aurora-tab flex-1 ${inputMode === mode ? 'active' : ''}`}
                      >
                        {mode === 'manual' && 'Manual'}
                        {mode === 'bulk' && 'Bulk'}
                        {mode === 'ocr' && 'Auto'}
                      </button>
                    ))}
                  </div>

                  {/* Input Areas */}
                  <div className="relative z-10">
                    {inputMode === 'manual' && (
                      <div className="space-y-4 animate-in fade-in slide-in-from-left-4 duration-500">
                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Track Name</label>
                          <input
                            type="text"
                            value={manualTitle}
                            onChange={(e) => setManualTitle(e.target.value)}
                            className="aurora-input w-full text-sm"
                            placeholder="Enter track name"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Artist Name</label>
                          <input
                            type="text"
                            value={manualArtist}
                            onChange={(e) => setManualArtist(e.target.value)}
                            className="aurora-input w-full text-sm"
                            placeholder="Enter artist name"
                          />
                        </div>
                        <button
                          onClick={handleManualAdd}
                          className="aurora-btn aurora-btn-primary w-full py-3 text-sm font-semibold"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Add Track</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    {inputMode === 'bulk' && (
                      <div className="space-y-4 animate-in fade-in slide-in-from-left-4 duration-500">
                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Track List (Track - Artist per line)</label>
                          <textarea
                            value={bulkText}
                            onChange={(e) => setBulkText(e.target.value)}
                            className="aurora-input w-full h-32 font-mono text-xs leading-relaxed resize-none"
                            placeholder={`Snooze - SZA\nvampire - Olivia Rodrigo\nLovin on Me - Jack Harlow`}
                          />
                        </div>
                        <button
                          onClick={handleBulkAdd}
                          className="aurora-btn aurora-btn-primary w-full py-3 text-sm font-semibold"
                        >
                          <ClipboardList className="w-4 h-4" />
                          <span>Import All</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    {inputMode === 'ocr' && (
                      <div className="space-y-6 animate-in fade-in slide-in-from-left-4 duration-500 text-center py-8">
                        <div className="w-16 h-16 mx-auto bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 rounded-full flex items-center justify-center animate-pulse">
                          <Sparkles className="w-8 h-8 text-violet-400" />
                        </div>
                        <div className="space-y-2">
                          <h3 className="text-lg font-bold text-white">AI Magic Scan</h3>
                          <p className="text-slate-400 text-sm leading-relaxed max-w-md mx-auto">
                            Extract track information from images using OCR
                          </p>
                        </div>
                        <button
                          onClick={handleAnalyzeImages}
                          disabled={isAnalyzing || uploadedImages.length === 0}
                          className="aurora-btn aurora-btn-primary w-full py-3 text-sm font-semibold"
                        >
                          {isAnalyzing ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Sparkles className="w-4 h-4" />
                          )}
                          <span>{isAnalyzing ? 'Scanning...' : 'Start AI Scan'}</span>
                          {!isAnalyzing && <ArrowUpRight className="w-3 h-3" />}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Song List */}
                  <div className="mt-6 max-h-[400px] overflow-y-auto pr-2 space-y-3 relative z-10 custom-scrollbar">
                    {stagedSongs.length === 0 && (
                      <div className="h-[150px] flex flex-col items-center justify-center text-slate-500 opacity-50">
                        <Music className="w-8 h-8 mb-2" />
                        <p className="text-xs">No tracks added yet</p>
                      </div>
                    )}
                    {stagedSongs.map((song, index) => (
                      <div
                        key={song.id}
                        className="aurora-card p-3 rounded-xl transition-all duration-300 group/item hover:bg-white/5 border border-transparent hover:border-white/10"
                        style={{
                          animation: 'slideIn 0.5s ease',
                          animationDelay: `${index * 50}ms`
                        }}
                      >
                        {song.spotifyId ? (
                          <div className="relative">
                            <iframe
                              src={`https://open.spotify.com/embed/track/${song.spotifyId}?utm_source=generator&theme=0`}
                              width="100%"
                              height="80"
                              frameBorder="0"
                              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                              loading="lazy"
                              className="rounded-lg shadow-sm"
                            />
                            <button
                              onClick={() => removeSong(song.id)}
                              className="absolute -top-2 -right-2 p-1.5 bg-black/50 hover:bg-red-500/80 text-white rounded-full backdrop-blur-sm transition-all opacity-0 group-hover/item:opacity-100 shadow-lg border border-white/10"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-3">
                            <div className="w-8 flex items-center justify-center font-bold text-white/40 text-sm">
                              {index + 1}
                            </div>
                            <div className="flex-1 min-w-0 flex flex-col justify-center gap-0.5">
                              <div className="font-semibold truncate text-white text-sm group-hover/item:text-violet-200 transition-colors">
                                {song.title}
                              </div>
                              <div className="text-xs text-slate-400 truncate flex items-center gap-1.5">
                                <span className="w-1 h-1 rounded-full bg-slate-600"></span>
                                {song.artist}
                              </div>
                            </div>
                            <button
                              onClick={() => removeSong(song.id)}
                              className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all opacity-0 group-hover/item:opacity-100"
                              title="Remove track"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3">
                  <button
                    onClick={clearAll}
                    className="aurora-btn aurora-btn-ghost flex-1 py-3 text-sm text-slate-400"
                  >
                    <Trash2 className="w-4 h-4" />
                    Clear
                  </button>
                  <button
                    onClick={generatePlayer}
                    disabled={isGenerating || stagedSongs.length === 0}
                    className="aurora-btn aurora-btn-primary flex-[2] py-3 text-sm font-semibold"
                  >
                    {isGenerating ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4 fill-current" />
                    )}
                    <span>{isGenerating ? 'Generating...' : 'Get Started'}</span>
                    {!isGenerating && <ArrowUpRight className="w-3 h-3" />}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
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
      </main >

      {showPlaylistSelector && currentUser && (
        <PlaylistSelector
          userId={currentUser.id}
          onSelect={onPlaylistSelected}
          onClose={() => {
            setShowPlaylistSelector(false);
            setSelectedTrackUri(null);
          }}
        />
      )}
    </>
  );
}