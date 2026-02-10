import Phaser from 'phaser';

/**
 * Procedural audio via Web Audio API -- no audio files needed.
 * Generates all sound effects using oscillators and gain envelopes.
 * Background music is a simple looping melody.
 */
export class AudioManager {
    private ctx: AudioContext | null = null;
    private musicOsc: OscillatorNode | null = null;
    private musicGain: GainNode | null = null;
    private musicTimeout: ReturnType<typeof setTimeout> | null = null;
    private musicPlaying: boolean = false;

    constructor(scene: Phaser.Scene) {
        try {
            const soundManager = scene.sound as Phaser.Sound.WebAudioSoundManager;
            if (soundManager && soundManager.context) {
                this.ctx = soundManager.context;
            }
        } catch {
            // Web Audio not available -- AudioManager will silently no-op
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

    /** Ensure AudioContext is running before playing */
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

        // Disconnect after done
        osc.onended = () => {
            osc.disconnect();
            gain.disconnect();
        };
    }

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
            // C4=262, E4=330, G4=392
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
            // C4, D4, E4, F4, G4, A4, B4, C5
            const scale = [262, 294, 330, 349, 392, 440, 494, 523];
            for (let i = 0; i < scale.length; i++) {
                this.playTone(scale[i], 100, 0.2, 'sine', now + i * 0.1);
            }
        });
    }

    /** Start looping background melody */
    startMusic(): void {
        if (this.musicPlaying) return;
        this.musicPlaying = true;

        this.ensureContext().then(ctx => {
            if (!ctx || !this.musicPlaying) return;

            // Simple 8-note melody: C4, E4, G4, C5, G4, E4, D4, F4
            const melody = [262, 330, 392, 523, 392, 330, 294, 349];
            const noteDuration = 0.4; // seconds per note

            const playLoop = () => {
                if (!this.musicPlaying || !this.ctx) return;

                const now = this.ctx.currentTime;
                this.musicGain = this.ctx.createGain();
                this.musicGain.gain.setValueAtTime(0.08, now);
                this.musicGain.connect(this.ctx.destination);

                this.musicOsc = this.ctx.createOscillator();
                this.musicOsc.type = 'sine';
                this.musicOsc.connect(this.musicGain);

                // Schedule frequency changes for each note
                for (let i = 0; i < melody.length; i++) {
                    this.musicOsc.frequency.setValueAtTime(melody[i], now + i * noteDuration);
                }

                this.musicOsc.start(now);
                this.musicOsc.stop(now + melody.length * noteDuration);

                this.musicOsc.onended = () => {
                    if (this.musicOsc) {
                        this.musicOsc.disconnect();
                        this.musicOsc = null;
                    }
                    if (this.musicGain) {
                        this.musicGain.disconnect();
                        this.musicGain = null;
                    }
                };

                // Schedule next loop iteration
                const loopDuration = melody.length * noteDuration * 1000;
                this.musicTimeout = setTimeout(() => {
                    if (this.musicPlaying) {
                        playLoop();
                    }
                }, loopDuration);
            };

            playLoop();
        });
    }

    /** Stop background music with brief fade-out */
    stopMusic(): void {
        this.musicPlaying = false;

        if (this.musicTimeout) {
            clearTimeout(this.musicTimeout);
            this.musicTimeout = null;
        }

        if (this.musicGain && this.ctx) {
            try {
                const now = this.ctx.currentTime;
                this.musicGain.gain.linearRampToValueAtTime(0, now + 0.2);
            } catch {
                // ignore
            }
        }

        if (this.musicOsc) {
            try {
                this.musicOsc.stop();
            } catch {
                // may already be stopped
            }
            this.musicOsc = null;
        }

        this.musicGain = null;
    }
}
