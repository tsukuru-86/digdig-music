/**
 * API Configuration
 * 
 * You can enter your API keys here directly for convenience.
 * WARNING: Do not commit this file to GitHub if you add real keys here.
 */

export const API_CONFIG = {
	spotify: {
		clientId: process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID || '',
		clientSecret: process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_SECRET || '',
	},
	gemini: {
		apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY || '',
	}
};

export const API_ENDPOINTS = {
	spotify: {
		token: 'https://accounts.spotify.com/api/token',
		search: 'https://api.spotify.com/v1/search',
		artist: (id: string) => `https://api.spotify.com/v1/artists/${id}`,
		topTracks: (id: string) => `https://api.spotify.com/v1/artists/${id}/top-tracks`,
	},

	gemini: {
		generateContent: (apiKey: string) => `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
	}
};
