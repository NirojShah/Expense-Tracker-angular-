import { ChangeDetectorRef, Component, ElementRef, HostListener, OnInit, inject } from '@angular/core';
import { RouterModule, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService, UserSession } from '../../services/auth.service';
import { InAppNotification, NotificationCenterService } from '../../services/notification.service';
import { ThemeService } from '../../services/theme.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterModule, CommonModule, FormsModule],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header implements OnInit {
  private authService = inject(AuthService);
  private notificationService = inject(NotificationCenterService);
  private themeService = inject(ThemeService);
  private elementRef = inject(ElementRef);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  currentUser: UserSession | null = null;
  searchQuery = '';
  unreadCount = 0;
  recentNotifications: InAppNotification[] = [];
  showNotificationsMenu = false;
  streamConnected = false;
  isDarkMode = false;

  ngOnInit(): void {
    this.isDarkMode = this.themeService.isDark;
    this.themeService.isDark$.subscribe(dark => {
      this.isDarkMode = dark;
      this.cdr.markForCheck();
    });
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      if (user) {
        this.notificationService.startRealtime();
      }
      this.cdr.markForCheck();
    });
    this.notificationService.unreadCount$.subscribe(count => {
      this.unreadCount = count;
      this.cdr.markForCheck();
    });
    this.notificationService.notifications$.subscribe(items => {
      this.recentNotifications = items.slice(0, 5);
      this.cdr.markForCheck();
    });
    this.notificationService.streamConnected$.subscribe(connected => {
      this.streamConnected = connected;
      this.cdr.markForCheck();
    });
    if (this.authService.isAuthenticated() && !this.currentUser) {
      this.authService.getProfile().subscribe({ error: () => {} });
    }
  }

  get displayName(): string {
    return this.currentUser?.fullName || this.currentUser?.email || 'User';
  }

  get initials(): string {
    return this.authService.getInitials();
  }

  toggleTheme(): void {
    this.themeService.toggleLightDark();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.showNotificationsMenu && !this.elementRef.nativeElement.contains(event.target)) {
      this.showNotificationsMenu = false;
      this.cdr.markForCheck();
    }
  }

  toggleNotificationsMenu(): void {
    this.showNotificationsMenu = !this.showNotificationsMenu;
    this.cdr.markForCheck();
  }

  closeNotificationsMenu(): void {
    this.showNotificationsMenu = false;
    this.cdr.markForCheck();
  }

  openNotification(item: InAppNotification): void {
    if (item.id && !item.read) {
      this.notificationService.markAsRead(item.id).subscribe({ error: () => {} });
    }
    this.showNotificationsMenu = false;
    this.router.navigate([item.actionUrl || '/notifications']);
  }

  markAllRead(event: Event): void {
    event.stopPropagation();
    this.notificationService.markAllAsRead().subscribe({ error: () => {} });
  }

  onSearchSubmit(): void {
    const q = this.searchQuery.trim();
    if (!q) return;
    this.router.navigate(['/my-expenses'], { queryParams: { q } });
  }

  logout(): void {
    this.notificationService.stopRealtime();
    this.authService.logout().subscribe({
      complete: () => this.router.navigate(['/login'])
    });
  }
}
