import Phaser from 'phaser';

/**
 * Procedural audio via Web Audio API -- no audio files needed.
 * Generates all sound effects using oscillators and gain envelopes.
 * Background music is a seamlessly looping melody using Web Audio scheduling.
 * Supports two distinct melodies: gameplay and hub/cutscene.
 */
export class AudioManager {
    private ctx: AudioContext | null = null;
    private musicPlaying: boolean = false;
    /** Scheduled oscillator nodes for the current and next loop iteration */
    private scheduledOscs: OscillatorNode[] = [];
    private scheduledGains: GainNode[] = [];
    /** The AudioContext time when the current loop iteration ends */
    private nextLoopTime: number = 0;
    /** Timer ID for scheduling the next iteration ahead of time */
    private scheduleTimer: ReturnType<typeof setInterval> | null = null;
    /** Master gain for music so we can fade out */
    private masterMusicGain: GainNode | null = null;

    // Gameplay melody: upbeat 8-note pattern
    private static readonly GAME_MELODY = [262, 330, 392, 523, 392, 330, 294, 349]; // C4 E4 G4 C5 G4 E4 D4 F4
    private static readonly GAME_NOTE_DURATION = 0.4;

    // Hub/cutscene melody: calmer, more whimsical 8-note pattern
    private static readonly HUB_MELODY = [392, 349, 330, 262, 294, 330, 349, 392]; // G4 F4 E4 C4 D4 E4 F4 G4
    private static readonly HUB_NOTE_DURATION = 0.5;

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

    /** Descending buzzer tone -- gate rejection feel */
    playReject(): void {
        this.ensureContext().then(ctx => {
            if (!ctx) return;
            const now = ctx.currentTime;

            // Two-tone descending buzz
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
            // C4, D4, E4, F4, G4, A4, B4, C5
            const scale = [262, 294, 330, 349, 392, 440, 494, 523];
            for (let i = 0; i < scale.length; i++) {
                this.playTone(scale[i], 100, 0.2, 'sine', now + i * 0.1);
            }
        });
    }

    /**
     * Schedule a single melody loop iteration using Web Audio timing.
     * Returns the end time of this iteration so the next can be scheduled seamlessly.
     */
    private scheduleMelodyIteration(
        melody: number[],
        noteDuration: number,
        startTime: number,
        volume: number
    ): number {
        if (!this.ctx || !this.masterMusicGain) return startTime;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        gain.gain.setValueAtTime(volume, startTime);

        // Schedule frequency changes for each note
        for (let i = 0; i < melody.length; i++) {
            osc.frequency.setValueAtTime(melody[i], startTime + i * noteDuration);
        }

        osc.connect(gain);
        gain.connect(this.masterMusicGain);

        const endTime = startTime + melody.length * noteDuration;
        osc.start(startTime);
        osc.stop(endTime);

        osc.onended = () => {
            osc.disconnect();
            gain.disconnect();
            // Remove from tracked arrays
            const oscIdx = this.scheduledOscs.indexOf(osc);
            if (oscIdx >= 0) this.scheduledOscs.splice(oscIdx, 1);
            const gainIdx = this.scheduledGains.indexOf(gain);
            if (gainIdx >= 0) this.scheduledGains.splice(gainIdx, 1);
        };

        this.scheduledOscs.push(osc);
        this.scheduledGains.push(gain);

        return endTime;
    }

    /**
     * Start a seamlessly looping melody.
     * Uses Web Audio lookahead scheduling to eliminate gaps between loop iterations.
     */
    private startMelodyLoop(melody: number[], noteDuration: number, volume: number): void {
        if (!this.ctx) return;

        // Create master gain for all music
        this.masterMusicGain = this.ctx.createGain();
        this.masterMusicGain.gain.setValueAtTime(volume, this.ctx.currentTime);
        this.masterMusicGain.connect(this.ctx.destination);

        const now = this.ctx.currentTime;

        // Schedule first two iterations immediately for seamless start
        this.nextLoopTime = this.scheduleMelodyIteration(melody, noteDuration, now, volume);
        this.nextLoopTime = this.scheduleMelodyIteration(melody, noteDuration, this.nextLoopTime, volume);

        // Use an interval to keep scheduling ahead of time (lookahead scheduling)
        const lookaheadMs = 500; // Check every 500ms
        const scheduleAhead = 2; // Schedule 2 seconds ahead

        this.scheduleTimer = setInterval(() => {
            if (!this.musicPlaying || !this.ctx) {
                this.clearScheduleTimer();
                return;
            }

            // Schedule iterations until we have enough lookahead
            while (this.nextLoopTime < this.ctx.currentTime + scheduleAhead) {
                this.nextLoopTime = this.scheduleMelodyIteration(
                    melody, noteDuration, this.nextLoopTime, volume
                );
            }
        }, lookaheadMs);
    }

    private clearScheduleTimer(): void {
        if (this.scheduleTimer) {
            clearInterval(this.scheduleTimer);
            this.scheduleTimer = null;
        }
    }

    /** Start looping gameplay background melody (seamless loop, no gap) */
    startMusic(): void {
        if (this.musicPlaying) return;
        this.musicPlaying = true;


        this.ensureContext().then(ctx => {
            if (!ctx || !this.musicPlaying) return;
            this.startMelodyLoop(
                AudioManager.GAME_MELODY,
                AudioManager.GAME_NOTE_DURATION,
                0.08
            );
        });
    }

    /** Start looping hub/cutscene background melody (calmer, whimsical) */
    startHubMusic(): void {
        if (this.musicPlaying) return;
        this.musicPlaying = true;


        this.ensureContext().then(ctx => {
            if (!ctx || !this.musicPlaying) return;
            this.startMelodyLoop(
                AudioManager.HUB_MELODY,
                AudioManager.HUB_NOTE_DURATION,
                0.06
            );
        });
    }

    /** Stop background music with brief fade-out */
    stopMusic(): void {
        this.musicPlaying = false;


        this.clearScheduleTimer();

        // Fade out master gain
        if (this.masterMusicGain && this.ctx) {
            try {
                const now = this.ctx.currentTime;
                this.masterMusicGain.gain.cancelScheduledValues(now);
                this.masterMusicGain.gain.setValueAtTime(
                    this.masterMusicGain.gain.value, now
                );
                this.masterMusicGain.gain.linearRampToValueAtTime(0, now + 0.2);
            } catch {
                // ignore
            }
        }

        // Stop all scheduled oscillators
        for (const osc of this.scheduledOscs) {
            try {
                osc.stop();
            } catch {
                // may already be stopped
            }
        }
        this.scheduledOscs = [];
        this.scheduledGains = [];

        // Disconnect master gain after fade completes
        const masterGain = this.masterMusicGain;
        this.masterMusicGain = null;
        if (masterGain) {
            setTimeout(() => {
                try {
                    masterGain.disconnect();
                } catch {
                    // ignore
                }
            }, 300);
        }
    }
}
