import { Injectable, OnDestroy, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, catchError, finalize, of, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

export type NotificationSeverity = 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER';

export interface InAppNotification {
  id: number | null;
  alertType: string;
  title: string;
  message: string;
  severity: NotificationSeverity;
  actionUrl?: string;
  read: boolean;
  createdAt: string;
}

export interface PushSubscriptionRecord {
  id: number;
  deviceName: string;
  endpoint: string;
  userAgent?: string;
  permissionState: string;
  active: boolean;
  createdAt: string;
  lastUsedAt?: string;
}

export interface LiveToast extends InAppNotification {
  toastId: string;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationCenterService implements OnDestroy {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private apiUrl = `${environment.apiUrl}/api/notifications`;

  private notificationsSubject = new BehaviorSubject<InAppNotification[]>([]);
  private unreadCountSubject = new BehaviorSubject<number>(0);
  private liveToastsSubject = new BehaviorSubject<LiveToast[]>([]);
  private pushPermissionSubject = new BehaviorSubject<string>(this.detectPermission());
  private streamConnectedSubject = new BehaviorSubject<boolean>(false);

  notifications$ = this.notificationsSubject.asObservable();
  unreadCount$ = this.unreadCountSubject.asObservable();
  liveToasts$ = this.liveToastsSubject.asObservable();
  pushPermission$ = this.pushPermissionSubject.asObservable();
  streamConnected$ = this.streamConnectedSubject.asObservable();

  private eventSource: EventSource | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private activeToken: string | null = null;
  private swRegistration: ServiceWorkerRegistration | null = null;

  constructor() {
    this.authService.currentUser$.subscribe(user => {
      const token = this.authService.getToken();
      if (user && token && this.authService.isAuthenticated()) {
        this.startRealtime(token);
      } else {
        this.stopRealtime();
      }
    });
  }

  ngOnDestroy(): void {
    this.stopRealtime();
  }

  private detectPermission(): string {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission || 'default';
  }

  startRealtime(token?: string | null): void {
    const authToken = token || this.authService.getToken();
    if (!authToken || !this.authService.isAuthenticated()) {
      return;
    }

    if (this.eventSource && this.activeToken === authToken) {
      return;
    }

    this.stopRealtime(false);
    this.activeToken = authToken;
    this.loadNotifications().subscribe({ error: () => {} });
    this.registerServiceWorker();

    if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
      return;
    }

    const streamUrl = `${this.apiUrl}/stream?access_token=${encodeURIComponent(authToken)}`;
    const es = new EventSource(streamUrl);
    this.eventSource = es;

    es.addEventListener('connected', () => {
      this.streamConnectedSubject.next(true);
    });

    es.addEventListener('notification', (event: MessageEvent) => {
      try {
        const incoming = JSON.parse(event.data) as InAppNotification;
        this.handleIncomingPush(incoming);
      } catch {
        // ignore malformed frames
      }
    });

    es.onerror = () => {
      this.streamConnectedSubject.next(false);
      if (this.eventSource) {
        this.eventSource.close();
        this.eventSource = null;
      }
      if (this.authService.isAuthenticated() && !this.reconnectTimer) {
        this.reconnectTimer = setTimeout(() => {
          this.reconnectTimer = null;
          this.activeToken = null;
          this.startRealtime(this.authService.getToken());
        }, 5000);
      }
    };
  }

  stopRealtime(clearState = true): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    this.activeToken = null;
    this.streamConnectedSubject.next(false);
    if (clearState) {
      this.notificationsSubject.next([]);
      this.unreadCountSubject.next(0);
      this.liveToastsSubject.next([]);
    }
  }

  loadNotifications(): Observable<InAppNotification[]> {
    return this.http.get<InAppNotification[]>(this.apiUrl).pipe(
      tap(list => {
        this.notificationsSubject.next(list);
        this.unreadCountSubject.next(list.filter(item => !item.read).length);
      })
    );
  }

  refreshUnreadCount(): Observable<{ unreadCount: number }> {
    return this.http.get<{ unreadCount: number }>(`${this.apiUrl}/unread-count`).pipe(
      tap(res => this.unreadCountSubject.next(res.unreadCount ?? 0))
    );
  }

  markAsRead(id: number): Observable<InAppNotification> {
    return this.http.patch<InAppNotification>(`${this.apiUrl}/${id}/read`, {}).pipe(
      tap(updated => {
        const next = this.notificationsSubject.value.map(item =>
          item.id === id ? { ...item, read: updated.read } : item
        );
        this.notificationsSubject.next(next);
        this.unreadCountSubject.next(next.filter(item => !item.read).length);
      })
    );
  }

  markAllAsRead(): Observable<{ updated: number }> {
    return this.http.post<{ updated: number }>(`${this.apiUrl}/mark-all-read`, {}).pipe(
      tap(() => {
        const next = this.notificationsSubject.value.map(item => ({ ...item, read: true }));
        this.notificationsSubject.next(next);
        this.unreadCountSubject.next(0);
      })
    );
  }

  deleteNotification(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => {
        const next = this.notificationsSubject.value.filter(item => item.id !== id);
        this.notificationsSubject.next(next);
        this.unreadCountSubject.next(next.filter(item => !item.read).length);
      })
    );
  }

  clearReadNotifications(): Observable<{ deleted: number }> {
    return this.http.delete<{ deleted: number }>(`${this.apiUrl}/clear-read`).pipe(
      tap(() => {
        const next = this.notificationsSubject.value.filter(item => !item.read);
        this.notificationsSubject.next(next);
      })
    );
  }

  sendTestPush(): Observable<InAppNotification> {
    return this.http.post<InAppNotification>(`${this.apiUrl}/test-push`, {}).pipe(
      tap(item => {
        // Deduplicate if SSE already delivered the same persisted ID
        const existing = this.notificationsSubject.value;
        if (item.id && !existing.some(n => n.id === item.id)) {
          const next = [item, ...existing];
          this.notificationsSubject.next(next);
          this.unreadCountSubject.next(next.filter(n => !n.read).length);
        }
      })
    );
  }

  getPushSubscriptions(): Observable<PushSubscriptionRecord[]> {
    return this.http.get<PushSubscriptionRecord[]>(`${this.apiUrl}/push-subscriptions`);
  }

  removePushSubscription(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/push-subscriptions/${id}`);
  }

  async requestBrowserPermissionAndRegister(): Promise<{ permission: string; registered?: PushSubscriptionRecord }> {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      this.pushPermissionSubject.next('unsupported');
      return { permission: 'unsupported' };
    }

    const permission = await Notification.requestPermission();
    this.pushPermissionSubject.next(permission);

    if (permission !== 'granted') {
      return { permission };
    }

    await this.registerServiceWorker();
    const deviceId = this.getOrCreateBrowserDeviceId();
    const payload = {
      deviceName: this.detectDeviceName(),
      endpoint: `browser-push://${deviceId}`,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 280) : 'Browser',
      permissionState: permission
    };

    return new Promise((resolve) => {
      this.http.post<PushSubscriptionRecord>(`${this.apiUrl}/push-subscriptions`, payload)
        .pipe(catchError(() => of(undefined)))
        .subscribe((registered) => resolve({ permission, registered }));
    });
  }

  dismissToast(toastId: string): void {
    this.liveToastsSubject.next(
      this.liveToastsSubject.value.filter(t => t.toastId !== toastId)
    );
  }

  private handleIncomingPush(incoming: InAppNotification): void {
    if (incoming.id !== null) {
      const current = this.notificationsSubject.value;
      const deduped = current.filter(n => n.id !== incoming.id);
      const next = [incoming, ...deduped].slice(0, 50);
      this.notificationsSubject.next(next);
      this.unreadCountSubject.next(next.filter(n => !n.read).length);
    }

    const toastId = `${incoming.id || Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const toast: LiveToast = { ...incoming, toastId };
    this.liveToastsSubject.next([toast, ...this.liveToastsSubject.value].slice(0, 4));
    setTimeout(() => this.dismissToast(toastId), 6000);

    this.showNativeBrowserNotification(incoming);
  }

  private async registerServiceWorker(): Promise<void> {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator) || this.swRegistration) {
      return;
    }
    try {
      this.swRegistration = await navigator.serviceWorker.register('/sw-notifications.js');
    } catch {
      // Service worker registration is best-effort
    }
  }

  private showNativeBrowserNotification(item: InAppNotification): void {
    if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') {
      return;
    }

    if (this.swRegistration && 'showNotification' in this.swRegistration) {
      this.swRegistration.showNotification(item.title, {
        body: item.message,
        icon: '/favicon.ico',
        data: { url: item.actionUrl || '/notifications' }
      }).catch(() => {});
      return;
    }

    try {
      new Notification(item.title, {
        body: item.message,
        icon: '/favicon.ico'
      });
    } catch {
      // ignore Notification constructor errors in restricted contexts
    }
  }

  private getOrCreateBrowserDeviceId(): string {
    const key = 'expense_push_device_id';
    if (typeof window !== 'undefined' && window.localStorage) {
      let existing = localStorage.getItem(key);
      if (!existing) {
        existing = `web-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        localStorage.setItem(key, existing);
      }
      return existing;
    }
    return `web-${Date.now()}`;
  }

  private detectDeviceName(): string {
    if (typeof navigator === 'undefined') {
      return 'Web Browser';
    }
    const ua = navigator.userAgent;
    const browser = ua.includes('Edg') ? 'Edge'
      : ua.includes('Chrome') ? 'Chrome'
      : ua.includes('Firefox') ? 'Firefox'
      : ua.includes('Safari') ? 'Safari' : 'Web Browser';
    const os = ua.includes('Windows') ? 'Windows'
      : ua.includes('Mac') ? 'macOS'
      : ua.includes('Linux') ? 'Linux' : 'Desktop';
    return `${browser} on ${os}`;
  }
}
