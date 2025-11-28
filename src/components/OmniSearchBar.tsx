'use client';

import { useState, useRef, useEffect } from 'react';
import { Search, Image as ImageIcon, Loader2, X } from 'lucide-react';
import { clsx } from 'clsx';

interface OmniSearchBarProps {
	onSearch: (term: string) => void;
	onImageSelect: (base64: string) => void;
	isLoading: boolean;
}

export default function OmniSearchBar({ onSearch, onImageSelect, isLoading }: OmniSearchBarProps) {
	const [query, setQuery] = useState('');
	const [isDragging, setIsDragging] = useState(false);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const inputRef = useRef<HTMLInputElement>(null);

	// Handle File Processing
	const handleFile = (file: File) => {
		if (file && file.type.startsWith('image/')) {
			const reader = new FileReader();
			reader.onloadend = () => {
				onImageSelect(reader.result as string);
				setQuery(''); // Clear text when image is selected
			};
			reader.readAsDataURL(file);
		}
	};

	// Paste Handler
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

	// Drag & Drop Handlers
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

	// Text Search Handler
	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		if (query.trim()) {
			onSearch(query.trim());
		}
	};

	return (
		<div className="w-full max-w-3xl mx-auto relative z-50">
			<form
				onSubmit={handleSubmit}
				className={clsx(
					"relative group transition-all duration-300",
					isDragging ? "scale-105" : "hover:scale-[1.01]"
				)}
				onDragOver={handleDragOver}
				onDragLeave={handleDragLeave}
				onDrop={handleDrop}
			>
				<div className={clsx(
					"flex items-center w-full h-16 px-6 rounded-full border transition-all duration-300 shadow-2xl backdrop-blur-xl",
					isDragging
						? "bg-[#1DB954]/20 border-[#1DB954] shadow-[#1DB954]/20"
						: "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20 focus-within:border-[#1DB954]/50 focus-within:bg-black/80"
				)}>
					{/* Search Icon */}
					<Search className={clsx(
						"w-6 h-6 mr-4 transition-colors",
						isDragging ? "text-[#1DB954]" : "text-zinc-400 group-focus-within:text-[#1DB954]"
					)} />

					{/* Input Field */}
					<input
						ref={inputRef}
						type="text"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						placeholder={isDragging ? "Drop image here..." : "Type an artist name or drop a photo..."}
						className="flex-1 bg-transparent border-none outline-none text-lg text-white placeholder-zinc-500 font-medium"
						disabled={isLoading}
					/>

					{/* Right Actions */}
					<div className="flex items-center gap-3 ml-4">
						{isLoading ? (
							<Loader2 className="w-5 h-5 animate-spin text-[#1DB954]" />
						) : (
							<>
								{query && (
									<button
										type="button"
										onClick={() => setQuery('')}
										className="p-1 hover:bg-white/10 rounded-full text-zinc-500 hover:text-white transition-colors"
									>
										<X className="w-5 h-5" />
									</button>
								)}
								<div className="w-px h-6 bg-white/10" />
								<button
									type="button"
									onClick={() => fileInputRef.current?.click()}
									className="p-2 hover:bg-white/10 rounded-full text-zinc-400 hover:text-[#1DB954] transition-colors group/icon"
									title="Upload Photo"
								>
									<ImageIcon className="w-6 h-6" />
								</button>
							</>
						)}
					</div>
				</div>

				{/* Hidden File Input */}
				<input
					type="file"
					ref={fileInputRef}
					className="hidden"
					accept="image/*"
					onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
				/>

				{/* Drag Overlay */}
				{isDragging && (
					<div className="absolute inset-0 rounded-full border-2 border-[#1DB954] flex items-center justify-center bg-black/50 backdrop-blur-sm pointer-events-none animate-in fade-in duration-200">
						<p className="text-[#1DB954] font-bold text-lg flex items-center gap-2">
							<ImageIcon className="w-6 h-6" />
							Drop to Search
						</p>
					</div>
				)}
			</form>
		</div>
	);
}
