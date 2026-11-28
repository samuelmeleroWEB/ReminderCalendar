import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class NotificationService {
    getPermissionStatus(): NotificationPermission | 'unsupported' {
        return window.isSecureContext && 'Notification' in window ? Notification.permission : 'unsupported';
    }

    async requestPermission(): Promise<void> {
        if (this.getPermissionStatus() === 'default') {
            await Notification.requestPermission();
        }
    }

    async showNotification(title: string, options: NotificationOptions): Promise<void> {
        if (this.getPermissionStatus() !== 'granted') return;

        const settings = { icon: 'assets/logo.svg', ...options };
        const registration = await navigator.serviceWorker?.getRegistration();
        if (registration?.active) {
            await registration.showNotification(title, settings);
        } else {
            new Notification(title, settings);
        }
    }
}
