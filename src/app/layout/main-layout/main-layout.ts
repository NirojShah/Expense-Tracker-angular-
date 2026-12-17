import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet } from '@angular/router';
import { Sidebar } from '../sidebar/sidebar';
import { Header } from '../header/header';
import { LiveToast, NotificationCenterService } from '../../services/notification.service';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, Sidebar, Header],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css',
})
export class MainLayout implements OnInit {
  private notificationService = inject(NotificationCenterService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  toasts: LiveToast[] = [];

  ngOnInit(): void {
    this.notificationService.liveToasts$.subscribe(toasts => {
      this.toasts = toasts;
      this.cdr.markForCheck();
    });
  }

  openToast(toast: LiveToast): void {
    if (toast.id && !toast.read) {
      this.notificationService.markAsRead(toast.id).subscribe({ error: () => {} });
    }
    this.notificationService.dismissToast(toast.toastId);
    this.router.navigate([toast.actionUrl || '/notifications']);
  }

  dismissToast(event: Event, toastId: string): void {
    event.stopPropagation();
    this.notificationService.dismissToast(toastId);
  }
}
