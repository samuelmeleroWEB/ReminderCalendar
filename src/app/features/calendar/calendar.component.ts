import { Component, DestroyRef, ElementRef, HostListener, NgZone, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, ChevronLeft, ChevronRight, CalendarDays, Plus, ArrowUpRight } from 'lucide-angular';
import { TaskService } from '../../core/services/task.service';
import { Task, compareTasks } from '../../core/models/task.model';
import { dateKey, offsetDays, offsetMonths, timeKey } from '../../core/models/local-date';
import { CalendarDayBadgeComponent } from '../../shared/components/calendar-day-badge/calendar-day-badge.component';
import { TimeFormatPipe } from '../../shared/pipes/time-format.pipe';

@Component({
    selector: 'app-calendar',
    standalone: true,
    imports: [RouterLink, LucideAngularModule, CalendarDayBadgeComponent, TimeFormatPipe],
    templateUrl: './calendar.component.html',
    styleUrl: './calendar.component.scss'
})
export class CalendarComponent {
    private readonly taskService = inject(TaskService);
    private readonly tasks = toSignal(this.taskService.tasks$, { requireSync: true });
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    private preferredDay = new Date().getDate();

    readonly icons = { ChevronLeft, ChevronRight, CalendarDays, Plus, ArrowUpRight };
    readonly weekdays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    readonly view = signal<'week' | 'month'>('month');
    readonly currentDate = signal(new Date());
    readonly now = signal(new Date());
    readonly today = computed(() => dateKey(this.now()));
    readonly clock = computed(() => timeKey(this.now()));
    readonly selectedKey = computed(() => dateKey(this.currentDate()));

    private readonly tasksByDate = computed(() => {
        const groups = new Map<string, Task[]>();
        for (const task of this.tasks().slice().sort(compareTasks)) {
            const day = groups.get(task.date) ?? [];
            day.push(task);
            groups.set(task.date, day);
        }
        return groups;
    });

    readonly selectedTasks = computed(() => this.tasksByDate().get(this.selectedKey()) ?? []);
    readonly selectedLabel = computed(() => this.fullDate(this.currentDate()));
    readonly days = computed(() => {
        const current = this.currentDate();
        const monthly = this.view() === 'month';
        const first = new Date(current);
        if (monthly) first.setDate(1);
        const start = offsetDays(first, -this.weekdayIndex(first));
        return Array.from({ length: monthly ? 42 : 7 }, (_, index) => {
            const date = offsetDays(start, index);
            const key = dateKey(date);
            const tasks = this.tasksByDate().get(key) ?? [];
            return { date, key, tasks, outside: monthly && date.getMonth() !== current.getMonth() };
        });
    });

    readonly periodLabel = computed(() => {
        if (this.view() === 'month') {
            return this.currentDate().toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
        }
        const days = this.days();
        return new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
            .formatRange(days[0].date, days[6].date);
    });

    constructor() {
        const zone = inject(NgZone);
        const timer = zone.runOutsideAngular(() => window.setInterval(() => zone.run(() => this.refreshClock()), 60000));
        inject(DestroyRef).onDestroy(() => window.clearInterval(timer));
    }

    @HostListener('window:focus')
    refreshClock() { this.now.set(new Date()); }

    fullDate(date: Date): string {
        return date.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    }

    movePeriod(offset: number) {
        const current = this.currentDate();
        if (this.view() === 'month') {
            this.currentDate.set(offsetMonths(current, offset, this.preferredDay));
        } else {
            this.selectDate(offsetDays(current, offset * 7));
        }
    }

    selectDate(date: Date) {
        this.preferredDay = date.getDate();
        this.currentDate.set(date);
    }

    handleDayKey(event: KeyboardEvent) {
        const current = this.currentDate();
        let next: Date;
        switch (event.key) {
            case 'ArrowLeft': next = offsetDays(current, -1); break;
            case 'ArrowRight': next = offsetDays(current, 1); break;
            case 'ArrowUp': next = offsetDays(current, -7); break;
            case 'ArrowDown': next = offsetDays(current, 7); break;
            case 'Home': next = offsetDays(current, -this.weekdayIndex(current)); break;
            case 'End': next = offsetDays(current, 6 - this.weekdayIndex(current)); break;
            case 'PageUp': next = offsetMonths(current, event.shiftKey ? -12 : -1, this.preferredDay); break;
            case 'PageDown': next = offsetMonths(current, event.shiftKey ? 12 : 1, this.preferredDay); break;
            default: return;
        }
        event.preventDefault();
        if (!event.key.startsWith('Page')) this.preferredDay = next.getDate();
        this.currentDate.set(next);
        requestAnimationFrame(() => this.host.nativeElement.querySelector<HTMLElement>(
            `[data-day="${dateKey(next)}"]`)?.focus());
    }

    private weekdayIndex(date: Date) {
        return (date.getDay() + 6) % 7;
    }
}
