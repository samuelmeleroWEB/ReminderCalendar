import { DestroyRef, Injectable, NgZone, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Task, compareTasks } from '../models/task.model';
import { dateKey } from '../models/local-date';
import { NotificationService } from './notification.service';
import { TaskService } from './task.service';

@Injectable({ providedIn: 'root' })
export class AlarmService {
    private readonly tasks = inject(TaskService);
    private readonly notifications = inject(NotificationService);
    private readonly zone = inject(NgZone);
    private readonly destroy = inject(DestroyRef);
    private readonly monitoredSince = Math.floor(Date.now() / 60000) * 60000;
    private readonly seen = new Set<string>();
    private readonly storageKey = 'daily_planner_alarm_delivery';

    private readonly active = signal<Task | null>(null);
    private queue: Task[] = [];
    private vibration?: number;

    readonly activeAlarm = this.active.asReadonly();
    readonly waiting = signal(0);

    constructor() {
        this.zone.runOutsideAngular(() => {
            const interval = window.setInterval(this.checkAlarms, 15000);
            window.addEventListener('focus', this.checkAlarms);
            document.addEventListener('visibilitychange', this.checkAlarms);
            this.destroy.onDestroy(() => {
                window.clearInterval(interval);
                window.removeEventListener('focus', this.checkAlarms);
                document.removeEventListener('visibilitychange', this.checkAlarms);
                this.stopVibration();
            });
        });
        this.tasks.tasks$.pipe(takeUntilDestroyed(this.destroy)).subscribe(this.checkAlarms);
    }

    dismissAlarm() {
        const task = this.active();
        if (task) this.tasks.updateTaskStatus(task.id, 'in-progress');
    }

    private readonly checkAlarms = () => {
        const now = new Date();
        const today = dateKey(now);
        const pending = new Map(this.tasks.getTasks()
            .filter(task => task.status === 'pending')
            .map(task => [this.key(task), task]));
        const due = [...pending.values()].filter(task => {
            if (task.date !== today || this.seen.has(this.key(task))) return false;
            const time = new Date(`${task.date}T${task.startTime}:00`).getTime();
            return time >= this.monitoredSince && time <= now.getTime();
        }).sort(compareTasks);
        const current = this.active();

        if (!due.length && !current && !this.queue.length) return;
        this.zone.run(() => {
            this.queue = this.queue.flatMap(task => {
                const updated = pending.get(this.key(task));
                return updated ? [updated] : [];
            });
            for (const task of due) {
                this.seen.add(this.key(task));
                this.queue.push(task);
                if (this.notifications.getPermissionStatus() === 'granted') {
                    void this.notifyOnce(task);
                }
            }
            if (current && !pending.has(this.key(current))) {
                this.stopVibration();
                this.active.set(null);
            }
            if (!this.active() && this.queue.length) {
                this.active.set(this.queue.shift()!);
                this.startVibration();
            }
            this.waiting.set(this.queue.length);
        });
    };

    private key(task: Task) {
        return `${task.date}:${task.startTime}:${task.id}`;
    }

    private async notifyOnce(task: Task) {
        const key = this.key(task);
        const deliver = async () => {
            let delivered: string[] = [];
            try {
                const stored: unknown = JSON.parse(localStorage.getItem(this.storageKey) ?? '[]');
                if (Array.isArray(stored)) {
                    delivered = stored.filter(value => typeof value === 'string' && value.startsWith(task.date));
                }
                if (delivered.includes(key)) return;
                localStorage.setItem(this.storageKey, JSON.stringify([...delivered, key]));
            } catch {
                // The notification tag also deduplicates when storage is unavailable.
            }
            await this.notifications.showNotification(task.title, {
                body: task.description || 'Es hora de comenzar tu tarea.',
                tag: key,
                requireInteraction: true
            });
        };
        try {
            if (navigator.locks) {
                await navigator.locks.request(this.storageKey, deliver);
            } else {
                await deliver();
            }
        } catch (error) {
            console.warn('El navegador no pudo mostrar la notificación', error);
        }
    }

    private startVibration() {
        if (!navigator.vibrate || document.visibilityState !== 'visible' ||
            navigator.userActivation?.hasBeenActive === false ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        this.zone.runOutsideAngular(() => {
            const vibrate = () => {
                if (document.visibilityState === 'visible') navigator.vibrate([500, 300, 500]);
            };
            vibrate();
            this.vibration = window.setInterval(vibrate, 2000);
        });
    }

    private stopVibration() {
        if (this.vibration === undefined) return;
        window.clearInterval(this.vibration);
        this.vibration = undefined;
        navigator.vibrate(0);
    }
}
