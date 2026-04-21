import './styles.css';
import { registerSW } from 'virtual:pwa-register';
import { Player } from './audio/player';
import { bindMediaSession } from './audio/mediaSession';
import { getNoiseUrl } from './audio/generator';
import { getSource, type NoiseKind } from './audio/sources';
import { loadSettings, saveSettings } from './state/settings';
import { createBigButton } from './ui/button';
import { createSettingsSheet } from './ui/settings';
import { createHint } from './ui/hint';

registerSW({ immediate: true });

const app = document.getElementById('app');
if (!app) throw new Error('#app mount point missing');

const settings = loadSettings();
const player = new Player();
player.setGain(settings.gain);

bindMediaSession(player);

async function applySource(soundId: string): Promise<void> {
  const s = getSource(soundId);
  if (!s) return;
  const url = await getNoiseUrl(s.id as NoiseKind);
  player.setSource(url);
}

// --- UI ---

const topBar = document.createElement('div');
topBar.className = 'top-bar';

const settingsBtn = document.createElement('button');
settingsBtn.type = 'button';
settingsBtn.className = 'icon-btn';
settingsBtn.setAttribute('aria-label', 'Sound settings');
settingsBtn.innerHTML =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
topBar.appendChild(settingsBtn);

const stage = document.createElement('main');
stage.className = 'stage';

const bigBtn = createBigButton(player);
stage.appendChild(bigBtn);

const chip = document.createElement('div');
chip.className = 'source-chip';
chip.textContent = getSource(settings.soundId)?.label ?? 'Pink noise';
stage.appendChild(chip);

app.append(topBar, stage);

const hint = createHint();
if (hint) app.appendChild(hint);

const sheet = createSettingsSheet({
  initialSoundId: settings.soundId,
  onSelect: (id) => {
    settings.soundId = id;
    saveSettings(settings);
    const label = getSource(id)?.label ?? id;
    chip.textContent = label;
    void applySource(id);
  },
});
document.body.append(sheet.backdrop, sheet.element);

settingsBtn.addEventListener('click', () => sheet.open());

// Kick off: preload the initial source so the first tap starts instantly.
void applySource(settings.soundId);

// If the system tells us to pause (e.g. phone call), reflect that in UI via
// the player state listener already wired by createBigButton.
