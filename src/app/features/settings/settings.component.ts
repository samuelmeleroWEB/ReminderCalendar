import { Component, HostListener, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeService } from '../../core/services/theme.service';
import { NotificationService } from '../../core/services/notification.service';
import { LucideAngularModule, User, Bell, Palette, Trash2 } from 'lucide-angular';

@Component({
    selector: 'app-settings',
    standalone: true,
    imports: [RouterLink, LucideAngularModule],
    templateUrl: './settings.component.html',
    styleUrl: './settings.component.scss'
})
export class SettingsComponent {
    readonly themeService = inject(ThemeService);
    private readonly notifications = inject(NotificationService);
    readonly icons = { User, Bell, Palette, Trash2 };
    readonly username = signal(localStorage.getItem('daily-planner-username') ?? '');
    readonly avatar = signal(localStorage.getItem('daily-planner-avatar'));
    readonly permission = signal(this.notifications.getPermissionStatus());
    readonly profileError = signal('');
    readonly themeError = signal('');
    readonly permissionError = signal('');

    @HostListener('window:focus')
    refreshPermission() {
        this.permission.set(this.notifications.getPermissionStatus());
    }

    updateUsername(input: HTMLInputElement) {
        this.profileError.set('');
        try {
            localStorage.setItem('daily-planner-username', input.value);
            this.username.set(input.value);
        } catch {
            this.profileError.set('No se pudo guardar el nombre. Comprueba el almacenamiento del navegador.');
        }
    }

    async updateAvatar(input: HTMLInputElement) {
        const file = input.files?.[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            this.profileError.set('Selecciona un archivo de imagen válido.');
            input.value = '';
            return;
        }
        const reader = new FileReader();
        reader.onload = () => this.saveAvatar(String(reader.result));
        reader.onerror = () => this.profileError.set('No se pudo leer la imagen seleccionada.');
        reader.readAsDataURL(file);
        input.value = '';
    }

    saveAvatar(avatar: string | null) {
        this.profileError.set('');
        try {
            if (avatar) localStorage.setItem('daily-planner-avatar', avatar);
            else localStorage.removeItem('daily-planner-avatar');
            this.avatar.set(avatar);
        } catch {
            this.profileError.set('No se pudo guardar la foto. Comprueba el almacenamiento o selecciona una imagen más pequeña.');
        }
    }

    async requestNotifications() {
        this.permissionError.set('');
        try {
            await this.notifications.requestPermission();
            this.refreshPermission();
        } catch {
            this.permissionError.set('El navegador no pudo solicitar el permiso de notificaciones.');
        }
    }

    selectTheme(id: string) {
        this.themeError.set('');
        try {
            this.themeService.setTheme(id);
        } catch {
            this.themeError.set('No se pudo guardar el tema. Comprueba el almacenamiento del navegador.');
        }
    }
}
