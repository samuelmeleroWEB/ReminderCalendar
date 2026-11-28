import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'timeFormat', standalone: true })
export class TimeFormatPipe implements PipeTransform {
    transform(time: string, duration?: number): string {
        if (!time || !duration) return time || '';

        const [hours, minutes] = time.split(':').map(Number);
        const end = (hours * 60 + minutes + duration) % 1440;
        const endHours = String(Math.floor(end / 60)).padStart(2, '0');
        const endMinutes = String(end % 60).padStart(2, '0');
        return `${time} – ${endHours}:${endMinutes}`;
    }
}
