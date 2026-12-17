import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AlertPreference, AlertService, MailAlertLog } from '../../services/alert.service';
import { NotificationCenterService, PushSubscriptionRecord } from '../../services/notification.service';
import { ThemeMode, ThemeService } from '../../services/theme.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './settings.html',
  styleUrl: './settings.css',
})
export class Settings implements OnInit {
  private readonly STORAGE_KEY = 'app_preferences';
  private alertService = inject(AlertService);
  private notificationService = inject(NotificationCenterService);
  private themeService = inject(ThemeService);
  private cdr = inject(ChangeDetectorRef);

  themeMode: ThemeMode = 'light';
  currency = 'USD ($)';
  dateFormat = 'MM/DD/YYYY';

  emailNotificationsEnabled = true;
  highExpenseAlertEnabled = true;
  alertThreshold = 500;
  weeklyDigestEnabled = false;
  alertEmail = '';
  smtpConfigured = false;

  inAppNotificationsEnabled = true;
  pushNotificationsEnabled = true;
  notifyOnExpenseCreate = true;
  notifyOnExpenseUpdate = false;
  notifyOnHighExpense = true;
  digestNotificationEnabled = true;
  browserPermission = 'default';
  pushSubscriptions: PushSubscriptionRecord[] = [];
  streamConnected = false;

  alertLogs: MailAlertLog[] = [];
  isLoading = false;
  isSaving = false;
  isTesting = false;
  savedMessage: string | null = null;
  errorMessage: string | null = null;

  ngOnInit(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          this.currency = parsed.currency || this.currency;
          this.dateFormat = parsed.dateFormat || this.dateFormat;
        } catch {
          // ignore invalid JSON
        }
      }
    }
    this.themeMode = this.themeService.currentMode;
    this.themeService.mode$.subscribe(mode => {
      this.themeMode = mode;
      this.cdr.markForCheck();
    });
    this.loadPreferences();
    this.loadLogs();
    this.loadPushSubscriptions();
    this.notificationService.pushPermission$.subscribe(perm => {
      this.browserPermission = perm;
      this.cdr.markForCheck();
    });
    this.notificationService.streamConnected$.subscribe(connected => {
      this.streamConnected = connected;
      this.cdr.markForCheck();
    });
  }

  loadPushSubscriptions(): void {
    this.notificationService.getPushSubscriptions().subscribe({
      next: (subs) => {
        this.pushSubscriptions = subs;
        this.cdr.markForCheck();
      },
      error: () => {}
    });
  }

  loadPreferences(): void {
    this.isLoading = true;
    this.alertService.getPreferences().subscribe({
      next: (pref: AlertPreference) => {
        this.emailNotificationsEnabled = pref.emailNotificationsEnabled;
        this.highExpenseAlertEnabled = pref.highExpenseAlertEnabled;
        this.alertThreshold = Number(pref.alertThreshold || 500);
        this.weeklyDigestEnabled = pref.weeklyDigestEnabled;
        this.alertEmail = pref.alertEmail || '';
        this.smtpConfigured = !!pref.smtpConfigured;
        this.inAppNotificationsEnabled = pref.inAppNotificationsEnabled ?? true;
        this.pushNotificationsEnabled = pref.pushNotificationsEnabled ?? true;
        this.notifyOnExpenseCreate = pref.notifyOnExpenseCreate ?? true;
        this.notifyOnExpenseUpdate = pref.notifyOnExpenseUpdate ?? false;
        this.notifyOnHighExpense = pref.notifyOnHighExpense ?? true;
        this.digestNotificationEnabled = pref.digestNotificationEnabled ?? true;
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  loadLogs(): void {
    this.alertService.getAlertLogs().subscribe({
      next: (logs) => {
        this.alertLogs = logs;
        this.cdr.markForCheck();
      },
      error: () => {}
    });
  }

  saveSettings(): void {
    this.themeService.setTheme(this.themeMode);
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem(
        this.STORAGE_KEY,
        JSON.stringify({
          currency: this.currency,
          dateFormat: this.dateFormat,
          themeMode: this.themeMode
        })
      );
    }

    this.isSaving = true;
    this.savedMessage = null;
    this.errorMessage = null;

    this.alertService.updatePreferences({
      emailNotificationsEnabled: this.emailNotificationsEnabled,
      highExpenseAlertEnabled: this.highExpenseAlertEnabled,
      alertThreshold: Number(this.alertThreshold || 500),
      weeklyDigestEnabled: this.weeklyDigestEnabled,
      alertEmail: this.alertEmail.trim(),
      inAppNotificationsEnabled: this.inAppNotificationsEnabled,
      pushNotificationsEnabled: this.pushNotificationsEnabled,
      notifyOnExpenseCreate: this.notifyOnExpenseCreate,
      notifyOnExpenseUpdate: this.notifyOnExpenseUpdate,
      notifyOnHighExpense: this.notifyOnHighExpense,
      digestNotificationEnabled: this.digestNotificationEnabled
    }).subscribe({
      next: (updated) => {
        this.smtpConfigured = !!updated.smtpConfigured;
        this.isSaving = false;
        this.savedMessage = 'Preferences and mail alert settings saved.';
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMessage = err?.error?.message || 'Failed to save mail alert settings.';
        this.cdr.markForCheck();
      }
    });
  }

  sendTestEmail(): void {
    this.isTesting = true;
    this.savedMessage = null;
    this.errorMessage = null;

    this.alertService.sendTestAlert().subscribe({
      next: (result) => {
        this.isTesting = false;
        this.savedMessage = result.status === 'SENT'
          ? `Test email delivered to ${result.recipientEmail}.`
          : `Test alert logged (${result.status}) for ${result.recipientEmail}. Configure MAIL_USERNAME & MAIL_PASSWORD for live SMTP delivery.`;
        this.loadLogs();
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isTesting = false;
        this.errorMessage = err?.error?.message || 'Failed to trigger test email alert.';
        this.cdr.markForCheck();
      }
    });
  }

  sendDigestNow(): void {
    this.isTesting = true;
    this.savedMessage = null;
    this.errorMessage = null;

    this.alertService.sendWeeklyDigest().subscribe({
      next: (result) => {
        this.isTesting = false;
        this.savedMessage = result.status === 'SENT'
          ? `Weekly digest delivered to ${result.recipientEmail}.`
          : `Weekly digest logged (${result.status}) for ${result.recipientEmail}.`;
        this.loadLogs();
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isTesting = false;
        this.errorMessage = err?.error?.message || 'Failed to trigger weekly digest.';
        this.cdr.markForCheck();
      }
    });
  }

  async enableBrowserPush(): Promise<void> {
    this.savedMessage = null;
    this.errorMessage = null;
    const result = await this.notificationService.requestBrowserPermissionAndRegister();
    this.browserPermission = result.permission;
    if (result.permission === 'granted') {
      this.pushNotificationsEnabled = true;
      this.savedMessage = 'Browser push notifications enabled and this device is registered.';
      this.loadPushSubscriptions();
    } else if (result.permission === 'denied') {
      this.errorMessage = 'Browser notification permission is blocked. Enable notifications in your browser site settings.';
    } else if (result.permission === 'unsupported') {
      this.errorMessage = 'Browser Notifications API is not supported in this browser; in-app live SSE toasts remain active.';
    }
    this.cdr.markForCheck();
  }

  sendTestPush(): void {
    this.isTesting = true;
    this.savedMessage = null;
    this.errorMessage = null;
    this.notificationService.sendTestPush().subscribe({
      next: () => {
        this.isTesting = false;
        this.savedMessage = 'Test push & in-app notification dispatched.';
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isTesting = false;
        this.errorMessage = err?.error?.message || 'Failed to dispatch test push notification.';
        this.cdr.markForCheck();
      }
    });
  }

  setThemeMode(mode: ThemeMode): void {
    this.themeMode = mode;
    this.themeService.setTheme(mode);
    this.savedMessage = `Theme switched to ${mode.charAt(0).toUpperCase() + mode.slice(1)} mode.`;
    this.cdr.markForCheck();
  }

  removePushDevice(id: number): void {
    this.notificationService.removePushSubscription(id).subscribe({
      next: () => {
        this.pushSubscriptions = this.pushSubscriptions.filter(s => s.id !== id);
        this.savedMessage = 'Push device removed.';
        this.cdr.markForCheck();
      },
      error: () => {
        this.errorMessage = 'Failed to remove push device.';
        this.cdr.markForCheck();
      }
    });
  }
}
