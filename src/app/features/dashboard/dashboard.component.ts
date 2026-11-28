import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartOptions } from 'chart.js';
import { LucideAngularModule, Timer, Flame, BarChart3 } from 'lucide-angular';
import { TaskService } from '../../core/services/task.service';
import { PomodoroService } from '../../core/services/pomodoro.service';
import { ThemeService } from '../../core/services/theme.service';
import { dateKey, offsetDays } from '../../core/models/local-date';

@Component({
    selector: 'app-dashboard',
    standalone: true,
    imports: [BaseChartDirective, LucideAngularModule],
    templateUrl: './dashboard.component.html',
    styleUrl: './dashboard.component.scss'
})
export class DashboardComponent {
    private readonly tasks = toSignal(inject(TaskService).tasks$, { requireSync: true });
    private readonly theme = inject(ThemeService).activeTheme;
    readonly pomodoro = inject(PomodoroService);
    readonly icons = { Timer, Flame, BarChart3 };

    readonly today = computed(() => this.tasks().filter(task => task.date === this.pomodoro.today()));
    readonly completed = computed(() => this.today().filter(task => task.status === 'completed').length);
    readonly pending = computed(() => this.today().filter(task => task.status === 'pending').length);
    readonly inProgress = computed(() => this.today().length - this.completed() - this.pending());
    readonly percentage = computed(() => this.today().length ? Math.round(this.completed() * 100 / this.today().length) : 0);
    readonly metrics = computed(() => [
        { label: 'Programadas', value: this.today().length },
        { label: 'Completadas', value: this.completed() },
        { label: 'En curso', value: this.inProgress() },
        { label: 'Pendientes', value: this.pending() }
    ]);

    private readonly completedByDate = computed(() => {
        const counts = new Map<string, number>();
        for (const task of this.tasks()) {
            if (task.status === 'completed') counts.set(task.date, (counts.get(task.date) ?? 0) + 1);
        }
        return counts;
    });

    readonly streak = computed(() => {
        this.pomodoro.today();
        const counts = this.completedByDate();
        let date = new Date();
        if (!counts.has(dateKey(date))) date = offsetDays(date, -1);
        let count = 0;
        while (counts.has(dateKey(date))) {
            count++;
            date = offsetDays(date, -1);
        }
        return count;
    });

    readonly hours = computed(() => {
        const counts = Array<number>(12).fill(0);
        for (const task of this.today()) {
            const hour = Number(task.startTime?.split(':')[0]);
            if (hour >= 0 && hour < 24) counts[Math.floor(hour / 2)]++;
        }
        return counts.map((count, index) => ({ label: `${String(index * 2).padStart(2, '0')}:00`, count }));
    });

    readonly week = computed(() => {
        this.pomodoro.today();
        return Array.from({ length: 7 }, (_, index) => {
            const date = offsetDays(new Date(), index - 6);
            return {
                label: date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }),
                count: this.completedByDate().get(dateKey(date)) ?? 0
            };
        });
    });

    readonly hasHourly = computed(() => this.hours().some(hour => hour.count > 0));
    readonly hasWeekly = computed(() => this.week().some(day => day.count > 0));

    readonly doughnut = computed<ChartConfiguration<'doughnut'>['data']>(() => ({
        labels: ['Completadas', 'Restantes'],
        datasets: [{
            data: [this.completed(), this.today().length - this.completed()],
            backgroundColor: [this.theme().primary, '#3B4047'],
            borderWidth: 0
        }]
    }));

    readonly bars = computed<ChartConfiguration<'bar'>['data']>(() => ({
        labels: this.hours().map(hour => hour.label),
        datasets: [{
            label: 'Tareas', data: this.hours().map(hour => hour.count),
            backgroundColor: this.theme().primary, borderRadius: 4, maxBarThickness: 24
        }]
    }));

    readonly line = computed<ChartConfiguration<'line'>['data']>(() => ({
        labels: this.week().map(day => day.label),
        datasets: [{
            label: 'Completadas', data: this.week().map(day => day.count),
            borderColor: this.theme().primary, backgroundColor: this.theme().primary,
            borderWidth: 2, pointRadius: 3
        }]
    }));

    readonly doughnutOptions: ChartOptions<'doughnut'> = {
        maintainAspectRatio: false, cutout: '82%', animation: false, events: [],
        plugins: { legend: { display: false }, tooltip: { enabled: false } }
    };

    readonly plotOptions: ChartOptions<'bar' | 'line'> = {
        maintainAspectRatio: false, animation: false,
        scales: {
            x: { grid: { display: false }, ticks: { color: '#A7ADB5', maxRotation: 0, maxTicksLimit: 7 } },
            y: { beginAtZero: true, grid: { color: '#3B4047' }, ticks: { precision: 0, color: '#A7ADB5' } }
        },
        plugins: { legend: { display: false } }
    };
}
