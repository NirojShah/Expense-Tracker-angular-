import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AlertService, MailAlertLog } from '../../services/alert.service';
import { InAppNotification, NotificationCenterService } from '../../services/notification.service';

export type NotificationFilter = 'all' | 'unread' | 'high' | 'mail';

interface FeedItem {
  id: number | null;
  source: 'in-app' | 'mail';
  alertType: string;
  title: string;
  description: string;
  time: string;
  unread: boolean;
  tone: 'blue' | 'green' | 'red' | 'purple';
  actionUrl?: string;
}

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './notifications.html',
  styleUrl: './notifications.css',
})
export class Notifications implements OnInit {
  private notificationService = inject(NotificationCenterService);
  private alertService = inject(AlertService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  inAppItems: InAppNotification[] = [];
  mailLogs: MailAlertLog[] = [];
  filter: NotificationFilter = 'all';
  isLoading = false;
  statusMessage: string | null = null;

  ngOnInit(): void {
    this.notificationService.notifications$.subscribe(items => {
      this.inAppItems = items;
      this.cdr.markForCheck();
    });
    this.refreshFeed();
  }

  refreshFeed(): void {
    this.isLoading = true;
    forkJoin({
      notifications: this.notificationService.loadNotifications(),
      alertLogs: this.alertService.getAlertLogs()
    }).subscribe({
      next: ({ alertLogs }) => {
        this.mailLogs = alertLogs;
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  get visibleItems(): FeedItem[] {
    const appFeed: FeedItem[] = this.inAppItems.map(n => ({
      id: n.id,
      source: 'in-app',
      alertType: n.alertType,
      title: n.title,
      description: n.message,
      time: new Date(n.createdAt).toLocaleString(),
      unread: !n.read,
      tone: n.severity === 'SUCCESS' ? 'green'
        : n.severity === 'DANGER' ? 'red'
        : n.severity === 'WARNING' ? 'purple' : 'blue',
      actionUrl: n.actionUrl
    }));

    const mailFeed: FeedItem[] = this.mailLogs.map(log => ({
      id: null,
      source: 'mail',
      alertType: log.alertType,
      title: `Mail [${log.status}]: ${log.subject}`,
      description: `To ${log.recipientEmail} (${log.alertType})${log.errorMessage ? ' — ' + log.errorMessage : ''}`,
      time: new Date(log.createdAt).toLocaleString(),
      unread: false,
      tone: log.status === 'SENT' ? 'green' : (log.status === 'FAILED' ? 'red' : 'blue')
    }));

    if (this.filter === 'unread') {
      return appFeed.filter(i => i.unread);
    }
    if (this.filter === 'high') {
      return [...appFeed, ...mailFeed].filter(i => i.alertType === 'HIGH_EXPENSE_ALERT');
    }
    if (this.filter === 'mail') {
      return mailFeed;
    }
    return [...appFeed, ...mailFeed];
  }

  setFilter(next: NotificationFilter): void {
    this.filter = next;
    this.cdr.markForCheck();
  }

  markRead(item: FeedItem): void {
    if (!item.id || !item.unread) {
      return;
    }
    this.notificationService.markAsRead(item.id).subscribe({
      next: () => this.cdr.markForCheck(),
      error: () => {}
    });
  }

  openItem(item: FeedItem): void {
    this.markRead(item);
    if (item.actionUrl && item.actionUrl !== '/notifications') {
      this.router.navigate([item.actionUrl]);
    }
  }

  deleteItem(event: Event, item: FeedItem): void {
    event.stopPropagation();
    if (!item.id) return;
    this.notificationService.deleteNotification(item.id).subscribe({
      next: () => this.cdr.markForCheck(),
      error: () => {}
    });
  }

  markAllRead(): void {
    this.notificationService.markAllAsRead().subscribe({
      next: () => {
        this.statusMessage = 'All notifications marked as read.';
        this.cdr.markForCheck();
      },
      error: () => {}
    });
  }

  clearRead(): void {
    this.notificationService.clearReadNotifications().subscribe({
      next: () => {
        this.statusMessage = 'Cleared read notifications.';
        this.cdr.markForCheck();
      },
      error: () => {}
    });
  }

  sendTestPush(): void {
    this.notificationService.sendTestPush().subscribe({
      next: () => {
        this.statusMessage = 'Test push notification sent.';
        this.cdr.markForCheck();
      },
      error: () => {}
    });
  }
}
