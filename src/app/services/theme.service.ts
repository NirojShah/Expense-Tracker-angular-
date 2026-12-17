import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type ThemeMode = 'light' | 'dark' | 'system';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly STORAGE_KEY = 'app_theme_mode';

  private modeSubject = new BehaviorSubject<ThemeMode>(this.loadInitialMode());
  private isDarkSubject = new BehaviorSubject<boolean>(false);

  mode$ = this.modeSubject.asObservable();
  isDark$ = this.isDarkSubject.asObservable();

  private mediaQuery: MediaQueryList | null = null;

  constructor() {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      this.mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      this.mediaQuery.addEventListener('change', () => {
        if (this.modeSubject.value === 'system') {
          this.applyTheme('system');
        }
      });
    }
    this.applyTheme(this.modeSubject.value);
  }

  get currentMode(): ThemeMode {
    return this.modeSubject.value;
  }

  get isDark(): boolean {
    return this.isDarkSubject.value;
  }

  setTheme(mode: ThemeMode): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem(this.STORAGE_KEY, mode);
    }
    this.modeSubject.next(mode);
    this.applyTheme(mode);
  }

  toggleLightDark(): void {
    this.setTheme(this.isDark ? 'light' : 'dark');
  }

  private loadInitialMode(): ThemeMode {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = localStorage.getItem(this.STORAGE_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        return saved;
      }
    }
    return 'light';
  }

  private applyTheme(mode: ThemeMode): void {
    const prefersDark = this.mediaQuery ? this.mediaQuery.matches : false;
    const dark = mode === 'dark' || (mode === 'system' && prefersDark);
    this.isDarkSubject.next(dark);

    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      root.classList.toggle('dark', dark);
      root.setAttribute('data-theme', dark ? 'dark' : 'light');
      root.style.colorScheme = dark ? 'dark' : 'light';
    }
  }
}

