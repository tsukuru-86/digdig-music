'use client';

import { useState, useRef, useEffect } from 'react';
import { Upload, Image as ImageIcon, Loader2 } from 'lucide-react';
import { clsx } from 'clsx';

interface ImageUploaderProps {
	onImageSelect: (base64: string) => void;
	isLoading: boolean;
}

export default function ImageUploader({ onImageSelect, isLoading }: ImageUploaderProps) {
	const [isDragging, setIsDragging] = useState(false);
	const fileInputRef = useRef<HTMLInputElement>(null);

	const handleFile = (file: File) => {
		if (file && file.type.startsWith('image/')) {
			const reader = new FileReader();
			reader.onloadend = () => {
				onImageSelect(reader.result as string);
			};
			reader.readAsDataURL(file);
		}
	};

	useEffect(() => {
		const handlePaste = (e: ClipboardEvent) => {
			if (e.clipboardData?.files && e.clipboardData.files.length > 0) {
				const file = e.clipboardData.files[0];
				if (file.type.startsWith('image/')) {
					handleFile(file);
				}
			}
		};

		window.addEventListener('paste', handlePaste);
		return () => window.removeEventListener('paste', handlePaste);
	}, []);

	const handleDragOver = (e: React.DragEvent) => {
		e.preventDefault();
		setIsDragging(true);
	};

	const handleDragLeave = (e: React.DragEvent) => {
		e.preventDefault();
		setIsDragging(false);
	};

	const handleDrop = (e: React.DragEvent) => {
		e.preventDefault();
		setIsDragging(false);
		if (e.dataTransfer.files && e.dataTransfer.files[0]) {
			handleFile(e.dataTransfer.files[0]);
		}
	};

	const handleClick = () => {
		fileInputRef.current?.click();
	};

	return (
		<div
			className={clsx(
				"relative w-full aspect-video max-w-2xl mx-auto rounded-[2rem] transition-all duration-500 cursor-pointer overflow-hidden group",
				isDragging
					? "border-2 border-[#1DB954] bg-[#1DB954]/10 scale-[1.02]"
					: "border border-white/10 hover:border-white/20 bg-white/5 hover:bg-white/10",
				isLoading ? "pointer-events-none" : ""
			)}
			onDragOver={handleDragOver}
			onDragLeave={handleDragLeave}
			onDrop={handleDrop}
			onClick={handleClick}
		>
			<input
				type="file"
				ref={fileInputRef}
				className="hidden"
				accept="image/*"
				onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
			/>

			{/* Animated Background Gradient */}
			<div className="absolute inset-0 bg-gradient-to-br from-[#1DB954]/0 via-transparent to-[#1DB954]/0 group-hover:from-[#1DB954]/5 group-hover:to-[#1DB954]/5 transition-all duration-700" />

			<div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-400 p-8 text-center z-10">
				{isLoading ? (
					<div className="flex flex-col items-center">
						<div className="relative w-20 h-20 mb-6">
							<div className="absolute inset-0 border-4 border-[#1DB954]/30 rounded-full animate-ping" />
							<div className="absolute inset-0 border-4 border-[#1DB954] border-t-transparent rounded-full animate-spin" />
						</div>
						<p className="text-2xl font-bold text-white tracking-tight animate-pulse">Analyzing Image...</p>
						<p className="text-sm text-zinc-500 mt-2">Identifying artist with AI</p>
					</div>
				) : (
					<>
						<div className="w-24 h-24 rounded-full bg-black/50 border border-white/10 flex items-center justify-center mb-8 group-hover:scale-110 group-hover:border-[#1DB954]/50 transition-all duration-500 shadow-2xl">
							<Upload className="w-10 h-10 text-zinc-400 group-hover:text-[#1DB954] transition-colors duration-300" />
						</div>
						<h3 className="text-3xl font-bold text-white mb-3 tracking-tight group-hover:text-[#1DB954] transition-colors">Upload Photo</h3>
						<p className="text-zinc-400 text-lg max-w-md leading-relaxed">
							Drag & drop, <span className="text-white font-medium border-b border-[#1DB954]">paste (Ctrl+V)</span>, or click to browse.
						</p>
					</>
				)}
			</div>
		</div>
	);
}
