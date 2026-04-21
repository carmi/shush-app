import type { NoiseKind } from './sources';

const SAMPLE_RATE = 44100;
const DURATION_SECONDS = 30;

const cache = new Map<NoiseKind, string>();

export async function getNoiseUrl(kind: NoiseKind): Promise<string> {
  const cached = cache.get(kind);
  if (cached) return cached;
  const blob = await renderNoise(kind);
  const url = URL.createObjectURL(blob);
  cache.set(kind, url);
  return url;
}

async function renderNoise(kind: NoiseKind): Promise<Blob> {
  const length = SAMPLE_RATE * DURATION_SECONDS;
  const ctx = new OfflineAudioContext(1, length, SAMPLE_RATE);
  const buffer = ctx.createBuffer(1, length, SAMPLE_RATE);
  const data = buffer.getChannelData(0);
  fillNoise(data, kind);

  // Short fade on the loop seam so the hard handoff between elements is
  // inaudible even if timing drifts.
  applyEdgeFade(data, Math.round(SAMPLE_RATE * 0.25));

  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(ctx.destination);
  src.start(0);
  const rendered = await ctx.startRendering();
  return audioBufferToWavBlob(rendered);
}

function fillNoise(data: Float32Array, kind: NoiseKind): void {
  switch (kind) {
    case 'white':
      fillWhite(data, 1);
      return;
    case 'pink':
      fillPink(data, 1);
      return;
    case 'brown':
      fillBrown(data, 1);
      return;
    case 'shhh':
      fillShhh(data);
      return;
    case 'ocean':
      fillOcean(data);
      return;
  }
}

function fillWhite(data: Float32Array, gain: number): void {
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * gain;
}

function fillPink(data: Float32Array, gain: number): void {
  // Paul Kellet's refined pink-noise filter.
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
    b6 = white * 0.115926;
    data[i] = pink * 0.11 * gain;
  }
}

function fillBrown(data: Float32Array, gain: number): void {
  // Integrate white noise with a leak term to prevent DC drift.
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) * 0.995;
    data[i] = last * 3.5 * gain;
  }
}

// Breath-rhythm shush: pink noise with a gentle one-pole high-pass (emphasizes
// sibilance) and a slow amplitude modulation at ~3.75-second breath cycles.
function fillShhh(data: Float32Array): void {
  fillPink(data, 1.6);
  // One-pole high-pass to push energy toward "sh" frequencies.
  let prevIn = 0;
  let prevOut = 0;
  const a = 0.94;
  for (let i = 0; i < data.length; i++) {
    const x = data[i]!;
    const y = a * (prevOut + x - prevIn);
    data[i] = y;
    prevIn = x;
    prevOut = y;
  }
  // Breath modulation: 8 breaths over 30 seconds (~3.75s/cycle).
  const cycles = 8;
  const periodSamples = data.length / cycles;
  for (let i = 0; i < data.length; i++) {
    const phase = (i % periodSamples) / periodSamples;
    // Asymmetric breath curve: quicker rise, longer fall, baseline 0.35.
    const env = 0.35 + 0.65 * Math.pow(Math.sin(Math.PI * phase), 1.6);
    data[i] = data[i]! * env;
  }
}

// Ocean: brown noise with slow AM suggesting a wave rolling in and out.
function fillOcean(data: Float32Array): void {
  fillBrown(data, 1.1);
  // 3 wave cycles over 30s = 10s per wave.
  const cycles = 3;
  const periodSamples = data.length / cycles;
  for (let i = 0; i < data.length; i++) {
    const phase = (i % periodSamples) / periodSamples;
    const env = 0.45 + 0.55 * Math.pow(Math.sin(Math.PI * phase), 2);
    data[i] = data[i]! * env;
  }
}

function applyEdgeFade(data: Float32Array, fadeSamples: number): void {
  const n = Math.min(fadeSamples, Math.floor(data.length / 4));
  for (let i = 0; i < n; i++) {
    const g = i / n;
    data[i] *= g;
    data[data.length - 1 - i] *= g;
  }
}

function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = numFrames * blockAlign;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) channels.push(buffer.getChannelData(c));
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      const channel = channels[c]!;
      const sample = Math.max(-1, Math.min(1, channel[i]!));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([ab], { type: 'audio/wav' });
}

function writeString(view: DataView, offset: number, s: string): void {
  for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
}
