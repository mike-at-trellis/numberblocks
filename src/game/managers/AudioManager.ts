import Phaser from 'phaser';

/**
 * Handles background music (MP3 files via Phaser sound) and
 * procedural SFX (Web Audio oscillators -- no audio files needed).
 */
export class AudioManager {
    private scene: Phaser.Scene;
    private ctx: AudioContext | null = null;

    /** Global music state -- persists across scene transitions */
    private static currentSound: Phaser.Sound.BaseSound | null = null;
    private static currentKey: string | null = null;

    constructor(scene: Phaser.Scene) {
        this.scene = scene;

        try {
            const soundManager = scene.sound as Phaser.Sound.WebAudioSoundManager;
            if (soundManager && soundManager.context) {
                this.ctx = soundManager.context;
            }
        } catch {
            // Web Audio not available -- SFX will silently no-op
        }

        // If audio context is locked, listen for unlock event
        if (scene.sound.locked) {
            scene.sound.once('unlocked', () => {
                try {
                    const sm = scene.sound as Phaser.Sound.WebAudioSoundManager;
                    if (sm && sm.context) {
                        this.ctx = sm.context;
                    }
                } catch {
                    // ignore
                }
            });
        }
    }

    /** Ensure AudioContext is running before playing SFX */
    private async ensureContext(): Promise<AudioContext | null> {
        if (!this.ctx) return null;
        if (this.ctx.state === 'suspended') {
            try {
                await this.ctx.resume();
            } catch {
                return null;
            }
        }
        return this.ctx;
    }

    /** Create and connect an oscillator with gain envelope */
    private playTone(
        freq: number,
        duration: number,
        volume: number,
        type: OscillatorType = 'sine',
        startTime?: number
    ): void {
        if (!this.ctx) return;
        const ctx = this.ctx;
        const now = startTime ?? ctx.currentTime;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(volume, now);
        gain.gain.linearRampToValueAtTime(0, now + duration / 1000);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + duration / 1000 + 0.05);

        osc.onended = () => {
            osc.disconnect();
            gain.disconnect();
        };
    }

    // ─── Music (MP3 playback via Phaser) ────────────────────────

    private static readonly MUSIC_VOLUME = 0.6;

    /** Switch to a track (no-op if already playing the same one) */
    private playTrack(key: string): void {
        if (AudioManager.currentKey === key && AudioManager.currentSound) return;

        // Stop current track if different
        AudioManager.stopCurrentTrack();

        if (this.scene.cache.audio.exists(key)) {
            AudioManager.currentKey = key;
            AudioManager.currentSound = this.scene.sound.add(key, {
                loop: true,
                volume: AudioManager.MUSIC_VOLUME,
            });
            AudioManager.currentSound.play();
        }
    }

    private static stopCurrentTrack(): void {
        if (AudioManager.currentSound) {
            AudioManager.currentSound.stop();
            AudioManager.currentSound.destroy();
            AudioManager.currentSound = null;
            AudioManager.currentKey = null;
        }
    }

    /** Start looping gameplay music (continues if already playing) */
    startMusic(): void {
        this.playTrack('music-game');
    }

    /** Start looping hub/cutscene music (continues if already playing) */
    startHubMusic(): void {
        this.playTrack('music-hub');
    }

    /** Explicitly stop all music */
    stopMusic(): void {
        AudioManager.stopCurrentTrack();
    }

    // ─── SFX (procedural via Web Audio) ─────────────────────────

    /** Short sine sweep up -- jump feel */
    playJump(): void {
        this.ensureContext().then(ctx => {
            if (!ctx) return;
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(200, now);
            osc.frequency.linearRampToValueAtTime(600, now + 0.1);
            gain.gain.setValueAtTime(0.15, now);
            gain.gain.linearRampToValueAtTime(0, now + 0.1);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.15);
            osc.onended = () => { osc.disconnect(); gain.disconnect(); };
        });
    }

    /** Quick low-frequency thud -- landing feel */
    playLand(): void {
        this.ensureContext().then(ctx => {
            if (!ctx) return;
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'square';
            osc.frequency.setValueAtTime(80, now);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.linearRampToValueAtTime(0, now + 0.05);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.08);
            osc.onended = () => { osc.disconnect(); gain.disconnect(); };
        });
    }

    /** Rising 3-note arpeggio -- power-up feel */
    playCombine(): void {
        this.ensureContext().then(ctx => {
            if (!ctx) return;
            const now = ctx.currentTime;
            const notes = [300, 450, 600];
            for (let i = 0; i < notes.length; i++) {
                this.playTone(notes[i], 80, 0.2, 'sine', now + i * 0.13);
            }
        });
    }

    /** Descending 3-note arpeggio -- reverse of combine */
    playSplit(): void {
        this.ensureContext().then(ctx => {
            if (!ctx) return;
            const now = ctx.currentTime;
            const notes = [600, 450, 300];
            for (let i = 0; i < notes.length; i++) {
                this.playTone(notes[i], 80, 0.2, 'sine', now + i * 0.13);
            }
        });
    }

    /** Triumphant major chord -- C major triad for 300ms */
    playGateOpen(): void {
        this.ensureContext().then(ctx => {
            if (!ctx) return;
            const now = ctx.currentTime;
            const chord = [262, 330, 392];
            for (const freq of chord) {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();

                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now);
                gain.gain.setValueAtTime(0, now);
                gain.gain.linearRampToValueAtTime(0.2, now + 0.05);
                gain.gain.linearRampToValueAtTime(0, now + 0.3);

                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now);
                osc.stop(now + 0.35);
                osc.onended = () => { osc.disconnect(); gain.disconnect(); };
            }
        });
    }

    /** Descending buzzer tone -- gate rejection feel */
    playReject(): void {
        this.ensureContext().then(ctx => {
            if (!ctx) return;
            const now = ctx.currentTime;

            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(300, now);
            osc.frequency.linearRampToValueAtTime(150, now + 0.25);
            gain.gain.setValueAtTime(0.15, now);
            gain.gain.linearRampToValueAtTime(0, now + 0.25);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.3);
            osc.onended = () => { osc.disconnect(); gain.disconnect(); };
        });
    }

    /** Quick high sparkle -- two quick high tones */
    playStarCollect(): void {
        this.ensureContext().then(ctx => {
            if (!ctx) return;
            const now = ctx.currentTime;
            this.playTone(800, 60, 0.15, 'sine', now);
            this.playTone(1200, 60, 0.15, 'sine', now + 0.06);
        });
    }

    /** Ascending major scale fanfare */
    playCelebration(): void {
        this.ensureContext().then(ctx => {
            if (!ctx) return;
            const now = ctx.currentTime;
            const scale = [262, 294, 330, 349, 392, 440, 494, 523];
            for (let i = 0; i < scale.length; i++) {
                this.playTone(scale[i], 100, 0.2, 'sine', now + i * 0.1);
            }
        });
    }
}
