import { Component, DestroyRef, HostListener, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationStart, RouteConfigLoadStart, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AlarmOverlayComponent } from './features/alarm-overlay/alarm-overlay.component';
import { RouteSkeletonComponent } from './shared/components/route-skeleton/route-skeleton.component';
import { LucideAngularModule, CalendarDays, ListTodo, Timer, BarChart3, X, Settings, Plus } from 'lucide-angular';
import { ThemeService } from './core/services/theme.service';
import { TaskService } from './core/services/task.service';

interface InstallPrompt extends Event {
    prompt(): Promise<void>;
    userChoice: Promise<unknown>;
}

@Component({
    selector: 'app-root',
    standalone: true,
    imports: [RouterOutlet, RouterLink, RouterLinkActive, AlarmOverlayComponent, RouteSkeletonComponent, LucideAngularModule],
    templateUrl: './app.component.html',
    styleUrl: './app.component.scss'
})
export class AppComponent {
    private readonly router = inject(Router);
    private deferredPrompt?: InstallPrompt;
    private lastPath?: string;

    readonly showInstallPrompt = signal(false);
    readonly loadingRoute = signal<string | null>(null);
    readonly failedUrl = signal<string | null>(null);
    readonly taskStorageError = inject(TaskService).readError;
    readonly icons = { X, Settings, Plus };
    readonly navigation = [
        { path: '/today', label: 'Hoy', icon: ListTodo },
        { path: '/calendar', label: 'Calendario', icon: CalendarDays },
        { path: '/focus', label: 'Enfoque', icon: Timer },
        { path: '/dashboard', label: 'Estadísticas', icon: BarChart3 }
    ];

    constructor() {
        inject(ThemeService);
        this.router.events.pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe(event => {
            if (event instanceof NavigationStart) {
                this.failedUrl.set(null);
                this.loadingRoute.set(null);
            } else if (event instanceof RouteConfigLoadStart) {
                this.loadingRoute.set(event.route.path ?? '');
            } else if (event instanceof NavigationError) {
                this.failedUrl.set(event.url);
                this.loadingRoute.set(null);
            } else if (event instanceof NavigationEnd) {
                this.loadingRoute.set(null);
                const path = event.urlAfterRedirects.split(/[?#]/, 1)[0];
                if (this.lastPath !== undefined && this.lastPath !== path) {
                    requestAnimationFrame(() => {
                        if (this.router.url !== event.urlAfterRedirects || document.querySelector('dialog[open]')) return;
                        const heading = document.querySelector<HTMLElement>('main h1');
                        if (heading) {
                            heading.tabIndex = -1;
                            heading.focus({ preventScroll: true });
                            window.scrollTo(0, 0);
                        }
                    });
                }
                this.lastPath = path;
            } else if (event instanceof NavigationCancel) {
                this.loadingRoute.set(null);
            }
        });
    }

    retryNavigation() {
        const url = this.failedUrl();
        if (url) window.location.assign(this.router.serializeUrl(this.router.parseUrl(url)));
    }

    @HostListener('window:beforeinstallprompt', ['$event'])
    onBeforeInstallPrompt(event: InstallPrompt) {
        event.preventDefault();
        this.deferredPrompt = event;
        this.showInstallPrompt.set(localStorage.getItem('dismissed_install_prompt') !== 'true');
    }

    async installPwa() {
        const prompt = this.deferredPrompt;
        if (!prompt) return;
        this.showInstallPrompt.set(false);
        this.deferredPrompt = undefined;
        await prompt.prompt();
        await prompt.userChoice;
    }

    dismissInstall() {
        this.showInstallPrompt.set(false);
        localStorage.setItem('dismissed_install_prompt', 'true');
    }
}
