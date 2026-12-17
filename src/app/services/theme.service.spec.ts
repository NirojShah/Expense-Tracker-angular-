import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  let service: ThemeService;

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    document.documentElement.removeAttribute('data-theme');
    TestBed.configureTestingModule({});
    service = TestBed.inject(ThemeService);
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    document.documentElement.removeAttribute('data-theme');
  });

  it('should persist and apply dark mode to documentElement', () => {
    expect(service.isDark).toBe(false);

    service.setTheme('dark');
    expect(service.currentMode).toBe('dark');
    expect(service.isDark).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('app_theme_mode')).toBe('dark');

    service.toggleLightDark();
    expect(service.currentMode).toBe('light');
    expect(service.isDark).toBe(false);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });
});

