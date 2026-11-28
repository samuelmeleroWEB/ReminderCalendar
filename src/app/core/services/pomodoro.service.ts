import { DestroyRef, Injectable, NgZone, inject, signal } from '@angular/core';
import { dateKey } from '../models/local-date';

export type PomodoroMode = 'focus' | 'short-break' | 'long-break';

@Injectable({
    providedIn: 'root'
})
export class PomodoroService {
    readonly MODES: Record<PomodoroMode, number> = {
        'focus': 25,
        'short-break': 5,
        'long-break': 15
    };

    timer = signal(this.MODES['focus'] * 60);
    currentMode = signal<PomodoroMode>('focus');
    isRunning = signal(false);
    sessionsCompleted = signal(0);
    totalFocusTime = signal(0); // in minutes, for dashboard

    readonly today = signal(dateKey());
    private interval: ReturnType<typeof setInterval> | undefined;
    private readonly STORAGE_KEY = 'pomodoro_stats';

    constructor() {
        this.loadStats();
        const zone = inject(NgZone);
        const refreshDate = () => {
            const key = dateKey();
            if (this.today() !== key) zone.run(() => this.refreshStatsDate());
        };
        zone.runOutsideAngular(() => {
            const interval = window.setInterval(refreshDate, 15000);
            window.addEventListener('focus', refreshDate);
            inject(DestroyRef).onDestroy(() => {
                window.clearInterval(interval);
                window.removeEventListener('focus', refreshDate);
            });
        });
        // Initialize timer based on default mode
        this.timer.set(this.MODES['focus'] * 60);
    }

    toggleTimer() {
        if (this.isRunning()) {
            this.pauseTimer();
        } else {
            this.startTimer();
        }
    }

    startTimer() {
        if (this.isRunning()) return;

        this.isRunning.set(true);
        this.interval = setInterval(() => {
            this.tick();
        }, 1000);
    }

    pauseTimer() {
        this.isRunning.set(false);
        clearInterval(this.interval);
    }

    resetTimer() {
        this.pauseTimer();
        this.timer.set(this.MODES[this.currentMode()] * 60);
    }

    setMode(mode: PomodoroMode) {
        this.currentMode.set(mode);
        this.resetTimer();
    }

    private tick() {
        if (this.timer() > 0) {
            this.timer.update(t => t - 1);
        } else {
            this.completeSession();
        }
    }

    private completeSession() {
        this.pauseTimer();
        this.vibrate();

        if (this.currentMode() === 'focus') {
            this.refreshStatsDate();
            this.sessionsCompleted.update(c => c + 1);
            this.totalFocusTime.update(t => t + this.MODES['focus']);
            this.saveStats();

            // Suggest break
            if (this.sessionsCompleted() % 4 === 0) {
                // Suggest long break
                // For now, auto switch or just let user decide. 
                // Requirement says "sugerir automáticamente". We'll switch to it but pause.
                this.setMode('long-break');
            } else {
                this.setMode('short-break');
            }
        } else {
            // Break over, storing state?
            this.setMode('focus');
        }
    }

    private vibrate() {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
            // Distinct pattern: 200ms on, 100ms off, 200ms on
            navigator.vibrate([200, 100, 200, 100, 200]);
        }
    }

    private refreshStatsDate() {
        const key = dateKey();
        if (this.today() === key) return;
        this.today.set(key);
        this.sessionsCompleted.set(0);
        this.totalFocusTime.set(0);
        this.loadStats();
    }

    private loadStats() {
        try {
            const stats = JSON.parse(localStorage.getItem(this.STORAGE_KEY) ?? 'null');
            if (stats?.date === this.today()) {
                this.sessionsCompleted.set(stats.sessions || 0);
                this.totalFocusTime.set(stats.totalTime || 0);
            }
        } catch (error) {
            console.warn('No se pudieron leer las estadísticas de concentración', error);
        }
    }

    private saveStats() {
        const stats = {
            date: this.today(),
            sessions: this.sessionsCompleted(),
            totalTime: this.totalFocusTime()
        };
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(stats));
        } catch (error) {
            console.warn('No se pudieron guardar las estadísticas de concentración', error);
        }
    }
}
