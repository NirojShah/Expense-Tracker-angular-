import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartOptions } from 'chart.js';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import {
  ExpenseService,
  ExpenseResponse,
  CategoryBreakdownItem
} from '../../services/expense.service';
import { AuthService } from '../../services/auth.service';
import { AdminService } from '../../services/admin.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [BaseChartDirective, CommonModule, RouterLink, FormsModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  private expenseService = inject(ExpenseService);
  private authService = inject(AuthService);
  private adminService = inject(AdminService);
  private cdr = inject(ChangeDetectorRef);

  recentExpenses: ExpenseResponse[] = [];
  categoryBreakdown: CategoryBreakdownItem[] = [];
  isLoading = false;
  totalExpenses = 0;
  expenseCount = 0;
  totalCategories = 0;
  totalUsers = 0;
  totalRoles = 0;
  scope: 'my' | 'all' = 'my';

  readonly chartPalette = ['#2563eb', '#3b82f6', '#60a5fa', '#0ea5e9', '#14b8a6', '#8b5cf6'];

  public lineChartData: ChartConfiguration<'line'>['data'] = {
    labels: [],
    datasets: [
      {
        data: [],
        label: 'Expenses',
        fill: true,
        tension: 0.4,
        borderColor: '#2563eb',
        backgroundColor: 'rgba(37, 99, 235, 0.1)',
        pointBackgroundColor: '#ffffff',
        pointBorderColor: '#2563eb',
        pointHoverBackgroundColor: '#2563eb',
        pointHoverBorderColor: '#ffffff',
        pointRadius: 4,
        pointHoverRadius: 6,
        borderWidth: 2
      }
    ]
  };

  public lineChartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        mode: 'index',
        intersect: false,
      }
    },
    scales: {
      x: {
        grid: { display: false }
      },
      y: {
        beginAtZero: true,
        grid: { color: '#e2e8f0' },
        border: { dash: [5, 5], display: false }
      }
    }
  };

  public doughnutChartData: ChartConfiguration<'doughnut'>['data'] = {
    labels: [],
    datasets: [
      {
        data: [],
        backgroundColor: this.chartPalette,
        borderWidth: 0,
        hoverOffset: 4
      }
    ]
  };

  public doughnutChartOptions: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '65%',
    plugins: {
      legend: { display: false }
    }
  };

  get isAdmin(): boolean {
    return this.authService.isAdmin();
  }

  get topCategoryName(): string {
    return this.categoryBreakdown[0]?.categoryName || 'None';
  }

  ngOnInit(): void {
    this.scope = this.isAdmin ? 'all' : 'my';
    this.loadData();
  }

  onScopeChange(): void {
    this.loadData();
  }

  loadData(): void {
    this.isLoading = true;

    this.expenseService.getSummary(this.scope).subscribe({
      next: (summary) => {
        this.totalExpenses = Number(summary.totalAmount || 0);
        this.expenseCount = summary.expenseCount || 0;
        this.totalCategories = summary.categoryCount || 0;
        this.categoryBreakdown = summary.categoryBreakdown || [];

        this.lineChartData = {
          labels: summary.monthlyTrend.map(m => m.month),
          datasets: [{
            ...this.lineChartData.datasets[0],
            data: summary.monthlyTrend.map(m => Number(m.amount || 0))
          }]
        };

        this.doughnutChartData = {
          labels: this.categoryBreakdown.map(c => c.categoryName),
          datasets: [{
            data: this.categoryBreakdown.map(c => Number(c.amount || 0)),
            backgroundColor: this.categoryBreakdown.map((_, i) => this.chartPalette[i % this.chartPalette.length]),
            borderWidth: 0,
            hoverOffset: 4
          }]
        };
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Error fetching dashboard summary', err);
        this.cdr.markForCheck();
      }
    });

    const expenses$ = this.scope === 'all' && this.isAdmin
      ? this.expenseService.getAll()
      : this.expenseService.getMyExpenses();

    expenses$.subscribe({
      next: (data) => {
        this.recentExpenses = [...data]
          .sort((a, b) => new Date(b.expenseDate).getTime() - new Date(a.expenseDate).getTime())
          .slice(0, 5);
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Error fetching expenses for dashboard', err);
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });

    if (this.isAdmin) {
      this.adminService.getUsers().subscribe({
        next: (users) => {
          this.totalUsers = users.length;
          this.cdr.markForCheck();
        },
        error: () => {}
      });
      this.adminService.getRoles().subscribe({
        next: (roles) => {
          this.totalRoles = roles.length;
          this.cdr.markForCheck();
        },
        error: () => {}
      });
    }
  }
}
