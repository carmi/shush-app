type PlayerState = 'stopped' | 'playing';
type Listener = (state: PlayerState) => void;

// Two-element handoff loop. Schedule the standby element to start shortly
// before the primary ends. Generated buffers and authored loops are expected
// to have short fade-in/out tails so the brief overlap is inaudible. This
// avoids relying on requestAnimationFrame for a volume ramp (which is paused
// while the PWA is backgrounded on iOS).
export class Player {
  private readonly a: HTMLAudioElement;
  private readonly b: HTMLAudioElement;
  private primary: HTMLAudioElement;
  private standby: HTMLAudioElement;
  private state: PlayerState = 'stopped';
  private currentUrl: string | null = null;
  private targetGain = 1.0;
  private readonly listeners = new Set<Listener>();
  private unlocked = false;
  private handoffInFlightFor: HTMLAudioElement | null = null;

  private static readonly OVERLAP_S = 0.3;

  constructor() {
    this.a = this.createElement();
    this.b = this.createElement();
    this.primary = this.a;
    this.standby = this.b;
    this.wireEvents(this.a);
    this.wireEvents(this.b);
  }

  setSource(url: string): void {
    if (url === this.currentUrl) return;
    this.currentUrl = url;
    const wasPlaying = this.state === 'playing';
    if (wasPlaying) this.stop();
    if (this.a.src !== url) this.a.src = url;
    if (this.b.src !== url) this.b.src = url;
    this.a.load();
    this.b.load();
    if (wasPlaying) void this.start();
  }

  setGain(v: number): void {
    this.targetGain = Math.max(0, Math.min(1, v));
    if (this.state === 'playing') this.primary.volume = this.targetGain;
  }

  async start(): Promise<void> {
    if (this.state === 'playing') return;
    if (!this.currentUrl) return;

    if (!this.unlocked) {
      try {
        await this.a.play();
        await this.b.play();
      } catch (err) {
        console.warn('Audio unlock failed', err);
        return;
      }
      this.a.pause();
      this.b.pause();
      this.a.currentTime = 0;
      this.b.currentTime = 0;
      this.unlocked = true;
    }

    this.primary = this.a;
    this.standby = this.b;
    this.primary.currentTime = 0;
    this.primary.volume = this.targetGain;
    this.standby.currentTime = 0;
    this.standby.volume = this.targetGain;
    this.handoffInFlightFor = null;

    try {
      await this.primary.play();
    } catch (err) {
      console.warn('Primary play failed', err);
      return;
    }
    this.setState('playing');
  }

  stop(): void {
    if (this.state === 'stopped') return;
    this.a.pause();
    this.b.pause();
    this.a.currentTime = 0;
    this.b.currentTime = 0;
    this.handoffInFlightFor = null;
    this.setState('stopped');
  }

  toggle(): void {
    if (this.state === 'playing') this.stop();
    else void this.start();
  }

  on(cb: Listener): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  get isPlaying(): boolean {
    return this.state === 'playing';
  }

  private createElement(): HTMLAudioElement {
    const el = new Audio();
    el.preload = 'auto';
    el.loop = false;
    el.setAttribute('playsinline', '');
    el.volume = 1;
    return el;
  }

  private wireEvents(el: HTMLAudioElement): void {
    el.addEventListener('timeupdate', () => this.onTimeUpdate(el));
    el.addEventListener('ended', () => this.onEnded(el));
  }

  private onTimeUpdate(el: HTMLAudioElement): void {
    if (this.state !== 'playing') return;
    if (el !== this.primary) return;
    if (this.handoffInFlightFor === el) return;
    const dur = el.duration;
    if (!isFinite(dur) || dur <= 0) return;
    if (dur - el.currentTime <= Player.OVERLAP_S) {
      this.handoff();
    }
  }

  private onEnded(el: HTMLAudioElement): void {
    // Reset so the element is ready for its next turn as primary.
    el.currentTime = 0;
  }

  private handoff(): void {
    const outgoing = this.primary;
    const incoming = this.standby;
    this.handoffInFlightFor = outgoing;

    incoming.currentTime = 0;
    incoming.volume = this.targetGain;
    const p = incoming.play();
    if (p) p.catch((err) => console.warn('Handoff play failed', err));

    this.primary = incoming;
    this.standby = outgoing;
  }

  private setState(s: PlayerState): void {
    if (this.state === s) return;
    this.state = s;
    for (const cb of this.listeners) cb(s);
  }
}
