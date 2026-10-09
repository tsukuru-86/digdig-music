import { spotifyError } from './spotify-error';

export interface SpotifyTrack {
  id: string;
  name: string;
  artists: { id: string; name: string }[];
  album: {
    name: string;
    images: { url: string }[];
  };
  external_urls: {
    spotify: string;
  };
  preview_url?: string | null;
}

export interface SpotifyArtist {
  id: string;
  name: string;
  images: { url: string }[];
  genres: string[];
}

export async function getArtist(accessToken: string, artistId: string): Promise<SpotifyArtist | null> {
  const response = await fetch(`https://api.spotify.com/v1/artists/${artistId}`, {
    headers: {
      'Authorization': 'Bearer ' + accessToken
    }
  });

  if (!response.ok) {
    return null;
  }

  return await response.json();
}

export async function getSpotifyAccessToken(): Promise<string> {
  const response = await fetch('/api/spotify/token', {
    method: 'POST',
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Spotify token route failed', {
      status: response.status,
      body: errorText
    });
    throw new Error('Failed to get Spotify access token');
  }

  const data = await response.json();
  return data.access_token;
}

export async function searchArtist(accessToken: string, artistName: string): Promise<SpotifyArtist | null> {
  const query = encodeURIComponent(artistName);
  const response = await fetch(`https://api.spotify.com/v1/search?q=${query}&type=artist&limit=1`, {
    headers: {
      'Authorization': 'Bearer ' + accessToken
    }
  });

  if (!response.ok) {
    throw await spotifyError(response);
  }

  const data = await response.json();
  if (data.artists && data.artists.items.length > 0) {
    return data.artists.items[0];
  }
  return null;
}

export async function getArtistTopTracks(accessToken: string, artistId: string): Promise<SpotifyTrack[]> {
  // Market is required for top tracks, using 'US' or 'JP' as default
  const response = await fetch(`https://api.spotify.com/v1/artists/${artistId}/top-tracks?market=JP`, {
    headers: {
      'Authorization': 'Bearer ' + accessToken
    }
  });

  if (!response.ok) {
    throw new Error('Failed to get artist top tracks');
  }

  const data = await response.json();
  return data.tracks;
}

export async function searchTrack(accessToken: string, query: string): Promise<SpotifyTrack | null> {
  const encodedQuery = encodeURIComponent(query);
  const response = await fetch(`https://api.spotify.com/v1/search?q=${encodedQuery}&type=track&limit=1`, {
    headers: {
      'Authorization': 'Bearer ' + accessToken
    }
  });

  if (!response.ok) {
    throw await spotifyError(response);
  }

  const data = await response.json();
  if (data.tracks && data.tracks.items.length > 0) {
    return data.tracks.items[0];
  }
  return null;
}
