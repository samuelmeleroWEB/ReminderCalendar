import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TASK_PRIORITIES, Task } from '../../../core/models/task.model';
import { TimeFormatPipe } from '../../pipes/time-format.pipe';
import { LucideAngularModule, Pencil, Trash2, Check } from 'lucide-angular';

@Component({
    selector: 'app-task-card',
    standalone: true,
    imports: [RouterLink, TimeFormatPipe, LucideAngularModule],
    templateUrl: './task-card.component.html',
    styleUrl: './task-card.component.scss'
})
export class TaskCardComponent {
    readonly task = input.required<Task>();
    readonly delete = output<void>();
    readonly statusChange = output<void>();
    readonly icons = { Pencil, Trash2, Check };
    readonly priority = computed(() => TASK_PRIORITIES.find(priority => priority.id === this.task().priority) ?? TASK_PRIORITIES[1]);
}
