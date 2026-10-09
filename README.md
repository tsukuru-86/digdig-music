This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## ローカルで連携を確認する

`npm run dev:local` で起動し、http://127.0.0.1:3001 を開きます。
`.env.local` に `SPOTIFY_CLIENT_ID`、`SPOTIFY_CLIENT_SECRET`、`GEMINI_API_KEY` を設定してください。
`SPOTIFY_REDIRECT_URI=http://127.0.0.1:3001/spotify-callback` とし、
Spotify Developer Dashboard の Redirect URIs にも同じURLを登録します。
既存の本番URLは残してください。設定画面の Spotify「接続」からログインできます。

Spotify Development Mode はアプリ所有者のPremium契約が必要です。
トークン取得が成功しても、Premiumが無効なら曲検索などが403になります。
契約変更の反映には数時間かかる場合があります。
画像スキャンのGoogle Gemini APIはGoogleログイン不要で、サーバー側のキーを使用します。
Spotify照合が失敗した場合も抽出した曲名は保持し、画面に失敗理由を表示します。

参考: [Spotify Redirect URIs](https://developer.spotify.com/documentation/web-api/concepts/redirect_uri)、
[2026年API移行ガイド](https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide)

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

