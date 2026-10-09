'use client';

import { useEffect, useRef, useState } from 'react';
import { analytics } from './analytics';

interface PreviewPlayerOptions {
	/** Called when a preview can't be played (dead URL, network, unsupported format). */
	onError?: (id: string) => void;
}

/**
 * Plays one 30s preview at a time. State follows the audio element's own events,
 * so switching tracks, the clip ending, or the OS pausing playback all stay in sync.
 */
export function usePreviewPlayer({ onError }: PreviewPlayerOptions = {}) {
	const audioRef = useRef<HTMLAudioElement | null>(null);
	const currentIdRef = useRef<string | null>(null);
	const onErrorRef = useRef(onError);
	const [playingId, setPlayingId] = useState<string | null>(null);
	const [failedId, setFailedId] = useState<string | null>(null);
	const [progress, setProgress] = useState(0);

	useEffect(() => {
		onErrorRef.current = onError;
	});

	useEffect(() => {
		return () => {
			const audio = audioRef.current;
			if (!audio) return;
			audio.pause();
			audio.removeAttribute('src');
			audio.load();
		};
	}, []);

	const fail = (id: string | null) => {
		if (!id) return;
		setPlayingId(null);
		setFailedId(id);
		onErrorRef.current?.(id);
	};

	const getAudio = () => {
		if (audioRef.current) return audioRef.current;
		const audio = new Audio();
		audio.preload = 'none';
		audio.addEventListener('play', () => {
			setPlayingId(currentIdRef.current);
			setFailedId(null);
		});
		audio.addEventListener('pause', () => setPlayingId(null));
		audio.addEventListener('ended', () => {
			setPlayingId(null);
			setProgress(0);
		});
		audio.addEventListener('timeupdate', () => {
			setProgress(audio.duration ? audio.currentTime / audio.duration : 0);
		});
		// Fires for the src being loaded (a dead link, a dropped connection, an unplayable file).
		audio.addEventListener('error', () => {
			if (audio.getAttribute('src')) fail(currentIdRef.current);
		});
		audioRef.current = audio;
		return audio;
	};

	const toggle = (id: string, url: string, label: string) => {
		const audio = getAudio();
		if (currentIdRef.current === id && !audio.paused) {
			audio.pause();
			return;
		}
		if (currentIdRef.current !== id || failedId === id) {
			currentIdRef.current = id;
			audio.src = url;
			setProgress(0);
		}
		audio.play().catch((error: unknown) => {
			// AbortError only means a newer track interrupted this one.
			if (!(error instanceof DOMException && error.name === 'AbortError')) fail(id);
		});
		analytics.previewPlay(label);
	};

	const stop = () => audioRef.current?.pause();

	return { playingId, failedId, progress, toggle, stop };
}
