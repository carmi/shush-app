import type { Player } from './player';

export function bindMediaSession(player: Player): void {
  if (!('mediaSession' in navigator)) return;

  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: 'Shushing',
      artist: 'Shush',
      album: 'Shush',
      artwork: [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
    });
  } catch {
    // Some browsers don't allow constructing MediaMetadata; non-fatal.
  }

  const setHandler = (action: MediaSessionAction, cb: () => void) => {
    try {
      navigator.mediaSession.setActionHandler(action, cb);
    } catch {
      // Action unsupported on this platform; ignore.
    }
  };

  setHandler('play', () => void player.start());
  setHandler('pause', () => player.stop());
  setHandler('stop', () => player.stop());

  player.on((state) => {
    navigator.mediaSession.playbackState = state === 'playing' ? 'playing' : 'paused';
  });
}
