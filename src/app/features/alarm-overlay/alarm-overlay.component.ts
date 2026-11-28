import { Component, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { LucideAngularModule, BellRing, ArrowRight } from 'lucide-angular';
import { AlarmService } from '../../core/services/alarm.service';

@Component({
    selector: 'app-alarm-overlay',
    standalone: true,
    imports: [LucideAngularModule],
    templateUrl: './alarm-overlay.component.html',
    styleUrl: './alarm-overlay.component.scss'
})
export class AlarmOverlayComponent {
    private readonly alarms = inject(AlarmService);
    private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
    readonly task = this.alarms.activeAlarm;
    readonly waiting = this.alarms.waiting;
    readonly error = signal('');
    readonly icons = { BellRing, ArrowRight };

    constructor() {
        effect(() => {
            const dialog = this.dialog()?.nativeElement;
            if (!dialog) return;
            if (this.task()) {
                if (!dialog.open) dialog.showModal();
            } else if (dialog.open) {
                dialog.close();
            }
        });
    }

    dismiss(event?: Event) {
        event?.preventDefault();
        this.error.set('');
        try {
            this.alarms.dismissAlarm();
        } catch {
            this.error.set('No se pudo iniciar la tarea. Vuelve a intentarlo.');
        }
    }
}
