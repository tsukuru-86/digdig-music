'use client';

import { useEffect, useRef, useState } from 'react';
import { isImageFile } from '@/lib/scan';

const carriesFiles = (event: DragEvent) => Array.from(event.dataTransfer?.types ?? []).includes('Files');

const isEditable = (target: EventTarget | null) =>
	target instanceof HTMLElement && (target.isContentEditable || target.tagName === 'TEXTAREA' || target.tagName === 'INPUT');

/**
 * Lets images be dropped anywhere on the page or pasted from the clipboard.
 * Returns whether files are currently being dragged over the window.
 */
export function useWindowImageDrop(onFiles: (files: File[]) => void) {
	const [isDragging, setIsDragging] = useState(false);
	const onFilesRef = useRef(onFiles);

	useEffect(() => {
		onFilesRef.current = onFiles;
	});

	useEffect(() => {
		// dragenter/dragleave fire for every child element, so count the nesting depth.
		let depth = 0;
		// Leaving the window fast can skip a dragleave and leave the count off; dragover
		// keeps firing while a drag is over the page, so its silence means the drag is gone.
		let staleTimer: ReturnType<typeof setTimeout> | undefined;
		const reset = () => {
			clearTimeout(staleTimer);
			depth = 0;
			setIsDragging(false);
		};
		const stillDragging = () => {
			clearTimeout(staleTimer);
			staleTimer = setTimeout(reset, 1000);
			setIsDragging(true);
		};

		const handleDragEnter = (event: DragEvent) => {
			if (!carriesFiles(event)) return;
			event.preventDefault();
			depth += 1;
			stillDragging();
		};
		const handleDragOver = (event: DragEvent) => {
			if (!carriesFiles(event)) return;
			// Without this the browser navigates away to the dropped file.
			event.preventDefault();
			if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
			stillDragging();
		};
		const handleDragLeave = (event: DragEvent) => {
			if (!carriesFiles(event)) return;
			depth = Math.max(0, depth - 1);
			if (depth === 0) reset();
		};
		const handleDrop = (event: DragEvent) => {
			if (!carriesFiles(event)) return;
			event.preventDefault();
			reset();
			onFilesRef.current(Array.from(event.dataTransfer?.files ?? []));
		};
		const handlePaste = (event: ClipboardEvent) => {
			const clipboard = event.clipboardData;
			// Leave text pastes into form fields alone.
			if (!clipboard || (isEditable(event.target) && clipboard.types.includes('text/plain'))) return;
			const files = Array.from(clipboard.files).filter(isImageFile);
			if (files.length === 0) return;
			event.preventDefault();
			onFilesRef.current(files);
		};

		window.addEventListener('dragenter', handleDragEnter);
		window.addEventListener('dragover', handleDragOver);
		window.addEventListener('dragleave', handleDragLeave);
		window.addEventListener('drop', handleDrop);
		window.addEventListener('paste', handlePaste);
		return () => {
			clearTimeout(staleTimer);
			window.removeEventListener('dragenter', handleDragEnter);
			window.removeEventListener('dragover', handleDragOver);
			window.removeEventListener('dragleave', handleDragLeave);
			window.removeEventListener('drop', handleDrop);
			window.removeEventListener('paste', handlePaste);
		};
	}, []);

	return isDragging;
}
