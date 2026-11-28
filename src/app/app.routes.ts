import { Routes } from '@angular/router';
import { TodayComponent } from './features/today/today.component';

export const routes: Routes = [
    { path: 'today', title: 'Hoy · Reminder Calendar', component: TodayComponent },
    {
        path: 'focus',
        title: 'Enfoque · Reminder Calendar',
        loadComponent: () => import('./features/focus/focus.component').then(m => m.FocusComponent)
    },
    {
        path: 'calendar',
        title: 'Calendario · Reminder Calendar',
        loadComponent: () => import('./features/calendar/calendar.component').then(m => m.CalendarComponent)
    },
    {
        path: 'dashboard',
        title: 'Estadísticas · Reminder Calendar',
        loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent)
    },
    {
        path: 'add-task',
        title: 'Nueva tarea · Reminder Calendar',
        loadComponent: () => import('./features/add-task/add-task.component').then(m => m.AddTaskComponent)
    },
    {
        path: 'edit-task/:id',
        title: 'Editar tarea · Reminder Calendar',
        loadComponent: () => import('./features/add-task/add-task.component').then(m => m.AddTaskComponent)
    },
    {
        path: 'settings',
        title: 'Ajustes · Reminder Calendar',
        loadComponent: () => import('./features/settings/settings.component').then(m => m.SettingsComponent)
    },
    { path: '', redirectTo: 'today', pathMatch: 'full' }
];
