import { Component, computed, inject } from '@angular/core';
import { PomodoroMode, PomodoroService } from '../../core/services/pomodoro.service';
import { LucideAngularModule, Play, Pause, RotateCcw, Timer, Coffee } from 'lucide-angular';

@Component({
    selector: 'app-focus',
    standalone: true,
    imports: [LucideAngularModule],
    templateUrl: './focus.component.html',
    styleUrl: './focus.component.scss'
})
export class FocusComponent {
    readonly pomodoro = inject(PomodoroService);
    readonly icons = { Play, Pause, RotateCcw, Timer, Coffee };
    readonly modes: { id: PomodoroMode; label: string }[] = [
        { id: 'focus', label: 'Concentración' },
        { id: 'short-break', label: 'Pausa corta' },
        { id: 'long-break', label: 'Pausa larga' }
    ];
    readonly label = computed(() => this.modes.find(mode => mode.id === this.pomodoro.currentMode())?.label ?? '');
    readonly formattedTime = computed(() => {
        const seconds = this.pomodoro.timer();
        return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
    });
    readonly progress = computed(() => {
        const duration = this.pomodoro.MODES[this.pomodoro.currentMode()] * 60;
        return this.pomodoro.timer() * 100 / duration;
    });
}
