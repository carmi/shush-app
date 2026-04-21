import type { Player } from '../audio/player';

export function createBigButton(player: Player): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.className = 'big-button';
  btn.type = 'button';
  btn.dataset.state = 'idle';
  btn.setAttribute('aria-pressed', 'false');
  btn.setAttribute('aria-label', 'Start shushing');

  const label = document.createElement('span');
  label.className = 'label';
  label.textContent = 'Tap to shush';
  btn.appendChild(label);

  btn.addEventListener('click', () => {
    // Haptic on Android; no-op on iOS (iOS ignores the Vibration API).
    navigator.vibrate?.(8);
    player.toggle();
  });

  player.on((state) => {
    const playing = state === 'playing';
    btn.dataset.state = playing ? 'playing' : 'idle';
    btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    btn.setAttribute('aria-label', playing ? 'Stop shushing' : 'Start shushing');
    label.textContent = playing ? 'Shushing…' : 'Tap to shush';
  });

  return btn;
}
