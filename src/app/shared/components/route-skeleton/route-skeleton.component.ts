import { Component, input } from '@angular/core';

@Component({
    selector: 'app-route-skeleton',
    standalone: true,
    templateUrl: './route-skeleton.component.html',
    styleUrls: [
        '../../../features/calendar/calendar.component.scss',
        '../../../features/focus/focus.component.scss',
        '../../../features/dashboard/dashboard.component.scss',
        '../../../features/add-task/add-task.component.scss',
        '../../../features/settings/settings.component.scss',
        './route-skeleton.component.scss'
    ]
})
export class RouteSkeletonComponent {
    readonly path = input.required<string>();
    readonly days = Array.from({ length: 49 }, (_, index) => index);
}
