'use client';

import { X, Play, Pause } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface PreviewPlayerProps {
	previewUrl: string;
	trackName: string;
	artistName: string;
	coverUrl?: string;
	onClose: () => void;
}

export default function PreviewPlayer({
	previewUrl,
	trackName,
	artistName,
	coverUrl,
	onClose
}: PreviewPlayerProps) {
	const audioRef = useRef<HTMLAudioElement | null>(null);
	const [isPlaying, setIsPlaying] = useState(false);
	const [currentTime, setCurrentTime] = useState(0);
	const [duration, setDuration] = useState(0);
	const [mounted, setMounted] = useState(false);

	useEffect(() => {
		setMounted(true);
		// Lock body scroll when modal is open
		document.body.style.overflow = 'hidden';

		return () => {
			document.body.style.overflow = '';
		};
	}, []);

	useEffect(() => {
		// Check if this is a track ID (for Spotify Embed) or a preview URL
		const isTrackId = !previewUrl.startsWith('http');

		if (isTrackId) {
			// This is a Spotify track ID, we'll use embed
			return;
		}

		// This is a preview URL, use audio element
		const audio = new Audio(previewUrl);
		audioRef.current = audio;

		audio.addEventListener('loadedmetadata', () => {
			setDuration(audio.duration);
		});

		audio.addEventListener('timeupdate', () => {
			setCurrentTime(audio.currentTime);
		});

		audio.addEventListener('ended', () => {
			setIsPlaying(false);
		});

		// Auto-play
		audio.play().then(() => {
			setIsPlaying(true);
		}).catch((error) => {
			console.error('Auto-play failed:', error);
		});

		return () => {
			audio.pause();
			audio.src = '';
		};
	}, [previewUrl]);

	const togglePlayPause = () => {
		if (!audioRef.current) return;

		if (isPlaying) {
			audioRef.current.pause();
			setIsPlaying(false);
		} else {
			audioRef.current.play();
			setIsPlaying(true);
		}
	};

	const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
		const newTime = parseFloat(e.target.value);
		if (audioRef.current) {
			audioRef.current.currentTime = newTime;
			setCurrentTime(newTime);
		}
	};

	const formatTime = (time: number) => {
		if (isNaN(time)) return '0:00';
		const minutes = Math.floor(time / 60);
		const seconds = Math.floor(time % 60);
		return `${minutes}:${seconds.toString().padStart(2, '0')}`;
	};

	// Check if this is a track ID (for Spotify Embed)
	const isTrackId = !previewUrl.startsWith('http');

	if (!mounted) {
		return null;
	}

	const modalContent = isTrackId ? (
		// Spotify Embed mode
		<div className="fixed top-0 left-0 right-0 bottom-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
			<div className="bg-gradient-to-br from-gray-900 via-purple-900/20 to-gray-900 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-purple-500/20" onClick={(e) => e.stopPropagation()}>
				<div className="flex items-center justify-between p-4 border-b border-purple-500/20">
					<div className="flex items-center gap-3 flex-1 min-w-0">
						{coverUrl && (
							<img
								src={coverUrl}
								alt={trackName}
								className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
							/>
						)}
						<div className="min-w-0">
							<div className="font-bold text-white truncate">{trackName}</div>
							<div className="text-sm text-gray-400 truncate">{artistName}</div>
						</div>
					</div>
					<button
						onClick={onClose}
						className="p-2 hover:bg-white/10 rounded-lg transition-colors ml-2 flex-shrink-0"
						aria-label="Close player"
					>
						<X className="w-5 h-5 text-gray-400" />
					</button>
				</div>

				<div className="p-4">
					<iframe
						src={`https://open.spotify.com/embed/track/${previewUrl}?utm_source=generator&theme=0`}
						width="100%"
						height="152"
						frameBorder="0"
						allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
						loading="lazy"
						className="rounded-lg"
					/>
				</div>

				<div className="px-4 pb-4 text-center text-xs text-gray-500">
					Powered by Spotify
				</div>
			</div>
		</div>
	) : (
		// Preview URL mode (30-second preview)
		<div className="fixed top-0 left-0 right-0 bottom-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
			<div className="bg-gradient-to-br from-gray-900 via-purple-900/20 to-gray-900 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-purple-500/20" onClick={(e) => e.stopPropagation()}>
				<div className="flex items-center justify-between p-4 border-b border-purple-500/20">
					<div className="flex items-center gap-3 flex-1 min-w-0">
						{coverUrl && (
							<img
								src={coverUrl}
								alt={trackName}
								className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
							/>
						)}
						<div className="min-w-0">
							<div className="font-bold text-white truncate">{trackName}</div>
							<div className="text-sm text-gray-400 truncate">{artistName}</div>
						</div>
					</div>
					<button
						onClick={onClose}
						className="p-2 hover:bg-white/10 rounded-lg transition-colors ml-2 flex-shrink-0"
						aria-label="Close player"
					>
						<X className="w-5 h-5 text-gray-400" />
					</button>
				</div>

				<div className="p-6 space-y-4">
					<div className="flex justify-center">
						<button
							onClick={togglePlayPause}
							className="w-16 h-16 rounded-full bg-purple-600 hover:bg-purple-700 flex items-center justify-center transition-colors shadow-lg"
							aria-label={isPlaying ? 'Pause' : 'Play'}
						>
							{isPlaying ? (
								<Pause className="w-8 h-8 text-white" />
							) : (
								<Play className="w-8 h-8 text-white ml-1" />
							)}
						</button>
					</div>

					<div className="space-y-2">
						<input
							type="range"
							min="0"
							max={duration || 0}
							value={currentTime}
							onChange={handleSeek}
							className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
							style={{
								background: `linear-gradient(to right, #a855f7 0%, #a855f7 ${(currentTime / duration) * 100}%, #374151 ${(currentTime / duration) * 100}%, #374151 100%)`
							}}
						/>
						<div className="flex justify-between text-xs text-gray-400">
							<span>{formatTime(currentTime)}</span>
							<span>{formatTime(duration)}</span>
						</div>
					</div>
				</div>

				<div className="px-4 pb-4 text-center text-xs text-gray-500">
					30-second preview • Powered by Spotify
				</div>
			</div>
		</div>
	);

	return createPortal(modalContent, document.body);
}
