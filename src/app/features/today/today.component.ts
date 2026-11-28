import { Component, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TaskService } from '../../core/services/task.service';
import { Task, compareTasks } from '../../core/models/task.model';
import { dateKey, isDateKey, localDate, offsetDays } from '../../core/models/local-date';
import { TaskCardComponent } from '../../shared/components/task-card/task-card.component';
import { LucideAngularModule, ChevronLeft, ChevronRight, Plus, CalendarCheck, ListTodo } from 'lucide-angular';

@Component({
    selector: 'app-today',
    standalone: true,
    imports: [NgTemplateOutlet, TaskCardComponent, LucideAngularModule, RouterLink],
    templateUrl: './today.component.html',
    styleUrl: './today.component.scss'
})
export class TodayComponent {
    private readonly taskService = inject(TaskService);
    private readonly router = inject(Router);
    private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });
    private readonly allTasks = toSignal(this.taskService.tasks$, { requireSync: true });

    readonly icons = { ChevronLeft, ChevronRight, Plus, CalendarCheck, ListTodo };
    readonly username = localStorage.getItem('daily-planner-username') || '';
    readonly avatar = localStorage.getItem('daily-planner-avatar');
    readonly error = signal('');
    readonly selectedDate = computed(() => {
        const key = this.params().get('date');
        return isDateKey(key) ? key : dateKey();
    });
    readonly formattedDate = computed(() => localDate(this.selectedDate()).toLocaleDateString('es-ES', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    }));
    readonly heading = computed(() => this.selectedDate() === dateKey() ? 'Hoy' :
        localDate(this.selectedDate()).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }));
    readonly tasks = computed(() => this.allTasks().filter(task => task.date === this.selectedDate()).sort(compareTasks));
    readonly active = computed(() => this.tasks().filter(task => task.status !== 'completed'));
    readonly completed = computed(() => this.tasks().filter(task => task.status === 'completed'));
    readonly progress = computed(() => this.tasks().length ? Math.round(this.completed().length * 100 / this.tasks().length) : 0);

    moveDay(offset: number) {
        this.error.set('');
        const date = dateKey(offsetDays(localDate(this.selectedDate()), offset));
        void this.router.navigate(['/today'], { queryParams: { date } });
    }

    deleteTask(task: Task) {
        if (!confirm(`¿Eliminar «${task.title}»?`)) return;
        this.changeTasks(() => this.taskService.deleteTask(task.id));
    }

    toggleStatus(task: Task) {
        this.changeTasks(() => this.taskService.updateTaskStatus(task.id, task.status === 'completed' ? 'pending' : 'completed'));
    }

    private changeTasks(action: () => void) {
        try {
            action();
            this.error.set('');
        } catch {
            this.error.set('No se pudo guardar el cambio. Comprueba el almacenamiento del navegador y vuelve a intentarlo.');
        }
    }
}
