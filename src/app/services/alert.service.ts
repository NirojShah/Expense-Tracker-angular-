import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface AlertPreference {
  emailNotificationsEnabled: boolean;
  highExpenseAlertEnabled: boolean;
  alertThreshold: number;
  weeklyDigestEnabled: boolean;
  alertEmail: string;
  smtpConfigured?: boolean;
  inAppNotificationsEnabled?: boolean;
  pushNotificationsEnabled?: boolean;
  notifyOnExpenseCreate?: boolean;
  notifyOnExpenseUpdate?: boolean;
  notifyOnHighExpense?: boolean;
  digestNotificationEnabled?: boolean;
  pushSubscriptionCount?: number;
}

export interface MailAlertLog {
  id: number;
  recipientEmail: string;
  alertType: string;
  subject: string;
  body: string;
  status: 'SENT' | 'SIMULATED_NO_SMTP' | 'FAILED';
  errorMessage?: string;
  createdAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class AlertService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/alerts`;

  getPreferences(): Observable<AlertPreference> {
    return this.http.get<AlertPreference>(`${this.apiUrl}/preferences`);
  }

  updatePreferences(payload: AlertPreference): Observable<AlertPreference> {
    return this.http.put<AlertPreference>(`${this.apiUrl}/preferences`, payload);
  }

  sendTestAlert(): Observable<MailAlertLog> {
    return this.http.post<MailAlertLog>(`${this.apiUrl}/test`, {});
  }

  sendWeeklyDigest(): Observable<MailAlertLog> {
    return this.http.post<MailAlertLog>(`${this.apiUrl}/digest`, {});
  }

  getAlertLogs(): Observable<MailAlertLog[]> {
    return this.http.get<MailAlertLog[]>(`${this.apiUrl}/logs`);
  }
}
