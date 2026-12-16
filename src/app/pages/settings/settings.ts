import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AlertPreference, AlertService, MailAlertLog } from '../../services/alert.service';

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
  private cdr = inject(ChangeDetectorRef);

  currency = 'USD ($)';
  dateFormat = 'MM/DD/YYYY';

  emailNotificationsEnabled = true;
  highExpenseAlertEnabled = true;
  alertThreshold = 500;
  weeklyDigestEnabled = false;
  alertEmail = '';
  smtpConfigured = false;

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
    this.loadPreferences();
    this.loadLogs();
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
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem(
        this.STORAGE_KEY,
        JSON.stringify({
          currency: this.currency,
          dateFormat: this.dateFormat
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
      alertEmail: this.alertEmail.trim()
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
}
