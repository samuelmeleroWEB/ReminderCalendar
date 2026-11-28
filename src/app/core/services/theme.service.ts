import { Injectable, signal, effect } from '@angular/core';

export interface Theme {
    id: string;
    name: string;
    primary: string;
    selection: string;
}

@Injectable({ providedIn: 'root' })
export class ThemeService {
    private readonly storageKey = 'daily-planner-theme';

    // The original default ID is kept for saved preferences.
    readonly themes: Theme[] = [
        { id: 'violet-dark', name: 'Grafito y lima', primary: '#C9EF62', selection: '#394333' },
        { id: 'midnight-blue', name: 'Azul medianoche', primary: '#9CCBFF', selection: '#293F55' },
        { id: 'emerald-green', name: 'Verde esmeralda', primary: '#93E3BF', selection: '#28473E' },
        { id: 'crimson-red', name: 'Rojo carmesí', primary: '#FFAAA5', selection: '#503738' },
        { id: 'dark-gold', name: 'Dorado oscuro', primary: '#F2C87B', selection: '#483F2D' }
    ];

    readonly activeTheme = signal(this.themes.find(theme => theme.id === localStorage.getItem(this.storageKey)) ?? this.themes[0]);

    constructor() {
        effect(() => {
            const theme = this.activeTheme();
            const styles = document.documentElement.style;
            styles.setProperty('--primary-color', theme.primary);
            styles.setProperty('--accent-color', theme.primary);
            styles.setProperty('--selection', theme.selection);
        });
    }

    setTheme(themeId: string) {
        const theme = this.themes.find(option => option.id === themeId);
        if (!theme) return;
        localStorage.setItem(this.storageKey, theme.id);
        this.activeTheme.set(theme);
    }
}
