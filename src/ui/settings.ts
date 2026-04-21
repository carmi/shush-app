import { sources } from '../audio/sources';

export type SettingsSheetOptions = {
  initialSoundId: string;
  onSelect: (soundId: string) => void;
};

export type SettingsSheet = {
  element: HTMLElement;
  backdrop: HTMLElement;
  open: () => void;
  close: () => void;
  setSelected: (id: string) => void;
};

export function createSettingsSheet(opts: SettingsSheetOptions): SettingsSheet {
  const backdrop = document.createElement('div');
  backdrop.className = 'sheet-backdrop';
  backdrop.dataset.open = 'false';
  backdrop.setAttribute('aria-hidden', 'true');

  const sheet = document.createElement('aside');
  sheet.className = 'sheet';
  sheet.dataset.open = 'false';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-label', 'Sound settings');

  const handle = document.createElement('div');
  handle.className = 'sheet-handle';
  sheet.appendChild(handle);

  const title = document.createElement('h2');
  title.className = 'sheet-title';
  title.textContent = 'Sound';
  sheet.appendChild(title);

  const list = document.createElement('ul');
  list.className = 'radio-list';
  list.setAttribute('role', 'radiogroup');
  list.setAttribute('aria-label', 'Sound type');
  sheet.appendChild(list);

  const radios: HTMLInputElement[] = [];
  for (const source of sources) {
    const row = document.createElement('li');
    const labelEl = document.createElement('label');
    labelEl.className = 'radio-row';

    const textSpan = document.createElement('span');
    textSpan.className = 'radio-label';
    textSpan.textContent = source.label;

    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'sound';
    input.value = source.id;
    input.checked = source.id === opts.initialSoundId;
    input.addEventListener('change', () => {
      if (input.checked) opts.onSelect(source.id);
    });
    radios.push(input);

    labelEl.appendChild(textSpan);
    labelEl.appendChild(input);
    row.appendChild(labelEl);
    list.appendChild(row);
  }

  const open = () => {
    sheet.dataset.open = 'true';
    backdrop.dataset.open = 'true';
    backdrop.setAttribute('aria-hidden', 'false');
  };

  const close = () => {
    sheet.dataset.open = 'false';
    backdrop.dataset.open = 'false';
    backdrop.setAttribute('aria-hidden', 'true');
  };

  const setSelected = (id: string) => {
    for (const r of radios) r.checked = r.value === id;
  };

  backdrop.addEventListener('click', close);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sheet.dataset.open === 'true') close();
  });

  return { element: sheet, backdrop, open, close, setSelected };
}
