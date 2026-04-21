const STORAGE_KEY = 'shush-app:v1';
const HINT_KEY = 'shush-app:hint-dismissed';

export type Settings = {
  soundId: string;
  gain: number;
};

const DEFAULTS: Settings = {
  soundId: 'pink',
  gain: 1.0,
};

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      soundId: typeof parsed.soundId === 'string' ? parsed.soundId : DEFAULTS.soundId,
      gain:
        typeof parsed.gain === 'number' && parsed.gain >= 0 && parsed.gain <= 1
          ? parsed.gain
          : DEFAULTS.gain,
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    // localStorage can throw in private browsing; non-fatal.
  }
}

export function isHintDismissed(): boolean {
  try {
    return localStorage.getItem(HINT_KEY) === '1';
  } catch {
    return false;
  }
}

export function dismissHint(): void {
  try {
    localStorage.setItem(HINT_KEY, '1');
  } catch {
    // ignore
  }
}
