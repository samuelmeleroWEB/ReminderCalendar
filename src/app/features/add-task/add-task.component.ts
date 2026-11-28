import { Component, DestroyRef, ElementRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { combineLatest } from 'rxjs';
import { LucideAngularModule, ArrowLeft, Bell, Check } from 'lucide-angular';
import { dateKey, isDateKey, offsetDays, timeKey } from '../../core/models/local-date';
import { TASK_PRIORITIES, TaskPriority } from '../../core/models/task.model';
import { TaskService } from '../../core/services/task.service';

@Component({
    selector: 'app-add-task',
    standalone: true,
    imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
    templateUrl: './add-task.component.html',
    styleUrl: './add-task.component.scss'
})
export class AddTaskComponent {
    private readonly fb = inject(FormBuilder).nonNullable;
    private readonly taskService = inject(TaskService);
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);
    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
    private editingId: string | null = null;

    readonly icons = { ArrowLeft, Bell, Check };
    readonly priorities = TASK_PRIORITIES;
    readonly isEditing = signal(false);
    readonly missing = signal(false);
    readonly error = signal('');

    readonly form = this.fb.group({
        title: ['', [Validators.required, Validators.pattern(/\S/)]],
        description: [''],
        date: [dateKey(), [(control: AbstractControl) => isDateKey(control.value) ? null : { date: true }]],
        startTime: [timeKey(), [Validators.required, Validators.pattern(/^(?:[01]\d|2[0-3]):[0-5]\d$/)]],
        duration: [30, [Validators.required, Validators.min(1), Validators.pattern(/^\d+$/)]],
        priority: this.fb.control<TaskPriority>('normal')
    });

    constructor() {
        combineLatest([this.route.paramMap, this.route.queryParamMap])
            .pipe(takeUntilDestroyed(inject(DestroyRef)))
            .subscribe(([params, query]) => {
                this.editingId = params.get('id');
                this.isEditing.set(!!this.editingId);
                this.error.set('');
                const task = this.editingId ? this.taskService.getTaskById(this.editingId) : undefined;
                this.missing.set(!!this.editingId && !task);
                const date = query.get('date');
                this.form.reset(task ? { ...task, description: task.description ?? '', priority: task.priority ?? 'normal' } : {
                    title: '', description: '', date: isDateKey(date) ? date : dateKey(),
                    startTime: timeKey(), duration: 30, priority: 'normal'
                });
            });
    }

    setQuickDate(offset: number) {
        this.form.controls.date.setValue(dateKey(offsetDays(new Date(), offset)));
    }

    onSubmit() {
        this.error.set('');
        this.form.markAllAsTouched();
        if (this.missing()) return;
        if (this.form.invalid) {
            this.element.nativeElement.querySelector<HTMLElement>('form .ng-invalid')?.focus();
            return;
        }

        const values = this.form.getRawValue();
        const task = { ...values, title: values.title.trim() };
        try {
            if (this.editingId) {
                this.taskService.updateTask(this.editingId, task);
            } else {
                this.taskService.addTask({ ...task, status: 'pending' });
            }
        } catch {
            this.error.set('No se pudo guardar la tarea. Comprueba el almacenamiento del navegador y vuelve a intentarlo.');
            return;
        }
        void this.router.navigate(['/today'], { queryParams: { date: task.date } });
    }
}
