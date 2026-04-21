import { dismissHint, isHintDismissed } from '../state/settings';

export function createHint(): HTMLElement | null {
  if (isHintDismissed()) return null;

  const el = document.createElement('div');
  el.className = 'hint';
  el.setAttribute('role', 'status');
  el.dataset.hidden = 'false';
  el.textContent =
    'For silent-mode playback, keep the ringer switch on. A native iOS version is coming.';

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'hint-close';
  close.setAttribute('aria-label', 'Dismiss');
  close.innerHTML =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  close.addEventListener('click', () => {
    el.dataset.hidden = 'true';
    dismissHint();
    setTimeout(() => el.remove(), 220);
  });
  el.appendChild(close);

  return el;
}
