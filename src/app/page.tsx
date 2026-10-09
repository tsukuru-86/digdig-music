'use client';

import { useState, useEffect } from 'react';
import { Plus, Play, Pause, Loader2, ArrowUpRight, ArrowLeft } from 'lucide-react';
import Image from 'next/image';
import SettingsModal from '@/components/SettingsModal';
import Studio from '@/components/studio/Studio';
import { addTracksToPlaylist, getUserProfile, getValidAccessToken } from '@/lib/spotify-user';
import { playTrack } from '@/lib/spotify-player';
import { analytics } from '@/lib/analytics';
import { artworkOf, isPlayable, type StagedSong, type StudioImage } from '@/lib/scan';
import { usePreviewPlayer } from '@/lib/use-preview-player';
import PlaylistSelector from '@/components/PlaylistSelector';


export default function Home() {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [images, setImages] = useState<StudioImage[]>([]);
  const [stagedSongs, setStagedSongs] = useState<StagedSong[]>([]);
  const [playerMode, setPlayerMode] = useState(false);
  const [isAddingToPlaylist, setIsAddingToPlaylist] = useState(false);
  const [showPlaylistSelector, setShowPlaylistSelector] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [selectedTrackUri, setSelectedTrackUri] = useState<string | null>(null);
  const preview = usePreviewPlayer();

  // Load staged songs from localStorage on mount
  useEffect(() => {
    const savedSongs = localStorage.getItem('digdig_staged_songs');
    if (savedSongs) {
      try {
        const parsed = JSON.parse(savedSongs);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // A Spotify lookup cut off by a reload never reports back; let it be retried instead.
          setStagedSongs(parsed.map((s: StagedSong) => (s.status === 'searching' ? { ...s, status: 'pending' } : s)));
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
      {playerMode ? (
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
            {/* --- Player View --- */}
            <div className="animate-in fade-in zoom-in-95 duration-700">
              <div className="flex justify-between items-center mb-12">
                <button
                  onClick={() => {
                    preview.stop();
                    setPlayerMode(false);
                  }}
                  className="aurora-btn aurora-btn-ghost px-4 py-3 text-sm"
                  aria-label="曲リストに戻る"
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
                {stagedSongs.filter(isPlayable).map((song, i) => {
                  const coverUrl = song.spotifyTrack?.album?.images?.[0]?.url || artworkOf(song, 'large');
                  const isPreviewPlaying = preview.playingId === song.id;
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
                                  <Image src={coverUrl} alt={song.title} fill unoptimized sizes="96px" className="object-cover" />
                                )}
                              </div>
                              <div>
                                <div className="shazam-card__title">{song.preview?.title || song.title}</div>
                                <div className="shazam-card__artist">{song.preview?.artist || song.artist}</div>
                              </div>
                            </div>
                            {/* Without Spotify, play the 30s preview */}
                            <button
                              className="shazam-card__play"
                              aria-label={isPreviewPlaying ? '試聴を止める' : '試聴する'}
                              aria-pressed={isPreviewPlaying}
                              onClick={() => song.preview && preview.toggle(song.id, song.preview.url, song.preview.title)}
                            >
                              {isPreviewPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                            </button>
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-2">
                          {(song.genre || song.preview?.genre) && (
                            <div className="shazam-card__pill">{song.genre || song.preview?.genre}</div>
                          )}
                          {song.spotifyId && song.preview && (
                            <button
                              onClick={() => preview.toggle(song.id, song.preview!.url, song.preview!.title)}
                              aria-pressed={isPreviewPlaying}
                              className="shazam-card__pill bg-white/10 hover:bg-white/20 transition-colors flex items-center gap-1.5"
                            >
                              {isPreviewPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                              <span>{isPreviewPlaying ? '停止' : '試聴'}</span>
                            </button>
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

                        {preview.failedId === song.id && (
                          <p role="alert" className="shazam-card__text">試聴を再生できませんでした。通信状況を確認して、もう一度お試しください。</p>
                        )}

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
                        {!spotifyLink && song.preview?.link && (
                          <div className="shazam-card__footer">
                            <div className="shazam-card__badge">Preview</div>
                            <a href={song.preview.link} target="_blank" rel="noreferrer" className="shazam-card__link">
                              Apple Musicで開く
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
          </div>
        </main>
      ) : (
        <Studio
          images={images}
          setImages={setImages}
          songs={stagedSongs}
          setSongs={setStagedSongs}
          onOpenPlayer={() => setPlayerMode(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />
      )}

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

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
