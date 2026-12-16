import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin } from 'rxjs';
import { ExpenseService } from '../../services/expense.service';
import { AuthService } from '../../services/auth.service';
import { AlertService } from '../../services/alert.service';

interface ActivityItem {
  title: string;
  description: string;
  time: string;
  unread: boolean;
  tone: 'blue' | 'green' | 'red';
}

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './notifications.html',
  styleUrl: './notifications.css',
})
export class Notifications implements OnInit {
  private expenseService = inject(ExpenseService);
  private authService = inject(AuthService);
  private alertService = inject(AlertService);
  private cdr = inject(ChangeDetectorRef);

  items: ActivityItem[] = [];
  isLoading = false;

  ngOnInit(): void {
    this.isLoading = true;
    const user = this.authService.getCurrentUser();
    const roleLabel = (user?.roles || []).join(', ') || 'ROLE_USER';

    forkJoin({
      expenses: this.expenseService.getMyExpenses(),
      alertLogs: this.alertService.getAlertLogs()
    }).subscribe({
      next: ({ expenses, alertLogs }) => {
        const mailItems: ActivityItem[] = alertLogs.slice(0, 6).map(log => ({
          title: `Mail Alert [${log.status}]: ${log.subject}`,
          description: `To ${log.recipientEmail} (${log.alertType})${log.errorMessage ? ' — ' + log.errorMessage : ''}`,
          time: new Date(log.createdAt).toLocaleString(),
          unread: true,
          tone: log.status === 'SENT' ? 'green' : (log.status === 'FAILED' ? 'red' : 'blue')
        }));

        const recentExpenses: ActivityItem[] = expenses.slice(0, 4).map(e => ({
          title: `Expense Logged: ${e.title}`,
          description: `$${Number(e.amount).toFixed(2)} in ${e.categoryName || 'General'} on ${e.expenseDate}.`,
          time: new Date(e.createdAt || e.expenseDate).toLocaleDateString(),
          unread: false,
          tone: 'blue'
        }));

        this.items = [
          ...mailItems,
          ...recentExpenses,
          {
            title: 'Active Session Authenticated',
            description: `Signed in as ${user?.email || 'current user'} with roles: ${roleLabel}.`,
            time: 'Current session',
            unread: false,
            tone: 'green'
          }
        ];
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.items = [
          {
            title: 'Active Session Authenticated',
            description: `Signed in as ${user?.email || 'current user'} with roles: ${roleLabel}.`,
            time: 'Current session',
            unread: false,
            tone: 'green'
          }
        ];
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  markAllRead(): void {
    this.items = this.items.map(item => ({ ...item, unread: false }));
    this.cdr.markForCheck();
  }
}
