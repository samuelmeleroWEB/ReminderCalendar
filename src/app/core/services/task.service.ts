import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { BehaviorSubject, map, Observable } from 'rxjs';
import { Task, TaskStatus } from '../models/task.model';

@Injectable({ providedIn: 'root' })
export class TaskService {
    private readonly storageKey = 'daily_planner_tasks';
    private readonly tasksSubject = new BehaviorSubject<Task[]>([]);
    private readonly failedToRead = signal(false);
    readonly tasks$ = this.tasksSubject.asObservable();
    readonly readError = this.failedToRead.asReadonly();

    constructor() {
        this.syncTasks();
        window.addEventListener('storage', this.onStorage);
        inject(DestroyRef).onDestroy(() => window.removeEventListener('storage', this.onStorage));
    }

    getTasks(): Task[] {
        return this.tasksSubject.value;
    }

    getTasksForDate(date: string): Observable<Task[]> {
        return this.tasks$.pipe(map(tasks => tasks.filter(task => task.date === date)));
    }

    addTask(task: Omit<Task, 'id'>): void {
        this.saveTasks([...this.readTasks(), { ...task, id: crypto.randomUUID() }]);
    }

    updateTask(id: string, updates: Partial<Task>): void {
        const tasks = this.readTasks();
        const index = tasks.findIndex(task => task.id === id);
        if (index < 0) throw new Error('Task no longer exists');
        tasks[index] = { ...tasks[index], ...updates };
        this.saveTasks(tasks);
    }

    deleteTask(id: string): void {
        this.saveTasks(this.readTasks().filter(task => task.id !== id));
    }

    updateTaskStatus(id: string, status: TaskStatus): void {
        this.updateTask(id, { status });
    }

    getTaskById(id: string): Task | undefined {
        return this.getTasks().find(task => task.id === id);
    }

    private readonly onStorage = (event: StorageEvent) => {
        if (event.key === this.storageKey || event.key === null) this.syncTasks();
    };

    private readTasks(): Task[] {
        const stored = localStorage.getItem(this.storageKey);
        const tasks: unknown = stored === null ? [] : JSON.parse(stored);
        if (!Array.isArray(tasks)) throw new Error('Invalid task storage');
        return tasks;
    }

    private syncTasks() {
        try {
            this.tasksSubject.next(this.readTasks());
            this.failedToRead.set(false);
        } catch (error) {
            this.failedToRead.set(true);
            console.error('No se pudieron leer las tareas guardadas', error);
        }
    }

    private saveTasks(tasks: Task[]) {
        localStorage.setItem(this.storageKey, JSON.stringify(tasks));
        this.failedToRead.set(false);
        this.tasksSubject.next(tasks);
    }
}
