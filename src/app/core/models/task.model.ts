export type TaskStatus = 'pending' | 'in-progress' | 'completed';

export const TASK_PRIORITIES = [
    { id: 'high', label: 'Alta' },
    { id: 'normal', label: 'Normal' },
    { id: 'low', label: 'Baja' }
] as const;

export type TaskPriority = typeof TASK_PRIORITIES[number]['id'];

export interface Task {
    id: string;
    title: string;
    description?: string;
    startTime: string;
    duration: number;
    status: TaskStatus;
    date: string;
    priority?: TaskPriority;
}

export function compareTasks(a: Task, b: Task): number {
    const order = { high: 0, normal: 1, low: 2 };
    return a.startTime.localeCompare(b.startTime) ||
        order[a.priority ?? 'normal'] - order[b.priority ?? 'normal'];
}
