import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ExpenseService, ExpenseResponse, ExpenseCreateRequest } from '../../services/expense.service';
import { CategoryService, CategoryResponse } from '../../services/category.service';
import { HasPermissionDirective } from '../../directives/has-permission.directive';

@Component({
  selector: 'app-my-expenses',
  standalone: true,
  imports: [CommonModule, FormsModule, HasPermissionDirective],
  templateUrl: './my-expenses.html',
  styleUrl: './my-expenses.css',
})
export class MyExpenses implements OnInit {
  private expenseService = inject(ExpenseService);
  private categoryService = inject(CategoryService);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);

  expenses: ExpenseResponse[] = [];
  categories: CategoryResponse[] = [];
  isLoading = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;

  searchTerm = '';
  selectedCategoryId = '';
  page = 1;
  readonly pageSize = 8;

  showModal = false;
  viewingExpense: ExpenseResponse | null = null;
  editingExpenseId: number | null = null;
  isSaving = false;
  formModel: ExpenseCreateRequest = this.emptyForm();

  get filteredExpenses(): ExpenseResponse[] {
    const q = this.searchTerm.trim().toLowerCase();
    return this.expenses.filter(e => {
      const matchesSearch = !q
        || e.title.toLowerCase().includes(q)
        || (e.description || '').toLowerCase().includes(q)
        || (e.categoryName || '').toLowerCase().includes(q);
      const matchesCategory = !this.selectedCategoryId
        || e.categoryId === Number(this.selectedCategoryId);
      return matchesSearch && matchesCategory;
    });
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredExpenses.length / this.pageSize));
  }

  get pagedExpenses(): ExpenseResponse[] {
    const start = (this.page - 1) * this.pageSize;
    return this.filteredExpenses.slice(start, start + this.pageSize);
  }

  get pageNumbers(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i + 1);
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      this.searchTerm = params['q'] || '';
      this.page = 1;
      this.cdr.markForCheck();
    });
    this.loadData();
  }

  loadData(): void {
    this.isLoading = true;
    this.expenseService.getMyExpenses().subscribe({
      next: (data) => {
        this.expenses = data;
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to load expenses.';
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });

    this.categoryService.getAll('my').subscribe({
      next: (cats) => {
        this.categories = cats;
        this.cdr.markForCheck();
      },
      error: () => {}
    });
  }

  onFilterChange(): void {
    this.page = 1;
  }

  openCreateModal(): void {
    this.editingExpenseId = null;
    this.formModel = this.emptyForm();
    if (this.categories.length > 0) {
      this.formModel.categoryId = this.categories[0].id;
    }
    this.errorMessage = null;
    this.showModal = true;
  }

  openEditModal(expense: ExpenseResponse): void {
    this.editingExpenseId = expense.id;
    this.formModel = {
      title: expense.title,
      amount: expense.amount,
      categoryId: expense.categoryId,
      expenseDate: expense.expenseDate,
      description: expense.description || ''
    };
    this.errorMessage = null;
    this.showModal = true;
  }

  openViewModal(expense: ExpenseResponse): void {
    this.viewingExpense = expense;
  }

  closeModal(): void {
    this.showModal = false;
    this.viewingExpense = null;
  }

  saveExpense(): void {
    if (!this.formModel.title.trim() || !this.formModel.amount || !this.formModel.categoryId || !this.formModel.expenseDate) {
      this.errorMessage = 'Please complete all required fields.';
      return;
    }

    this.isSaving = true;
    this.errorMessage = null;
    this.successMessage = null;

    const payload: ExpenseCreateRequest = {
      ...this.formModel,
      categoryId: Number(this.formModel.categoryId),
      amount: Number(this.formModel.amount)
    };

    const op$ = this.editingExpenseId
      ? this.expenseService.update(this.editingExpenseId, payload)
      : this.expenseService.create(payload);

    op$.subscribe({
      next: () => {
        this.isSaving = false;
        this.showModal = false;
        this.successMessage = this.editingExpenseId ? 'Expense updated.' : 'Expense created.';
        this.cdr.markForCheck();
        this.loadData();
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMessage = err?.error?.message || 'Failed to save expense.';
        this.cdr.markForCheck();
      }
    });
  }

  deleteExpense(expense: ExpenseResponse): void {
    if (!confirm(`Delete expense "${expense.title}"?`)) return;
    this.errorMessage = null;
    this.successMessage = null;

    this.expenseService.delete(expense.id).subscribe({
      next: () => {
        this.successMessage = 'Expense deleted.';
        this.cdr.markForCheck();
        this.loadData();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to delete expense.';
        this.cdr.markForCheck();
      }
    });
  }

  exportCsv(): void {
    const rows = [
      ['Title', 'Category', 'Amount', 'Expense Date', 'Description'],
      ...this.filteredExpenses.map(e => [
        `"${(e.title || '').replace(/"/g, '""')}"`,
        `"${(e.categoryName || '').replace(/"/g, '""')}"`,
        String(e.amount),
        e.expenseDate,
        `"${(e.description || '').replace(/"/g, '""')}"`
      ])
    ];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'my-expenses.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  private emptyForm(): ExpenseCreateRequest {
    return {
      title: '',
      amount: 0,
      categoryId: 0,
      expenseDate: new Date().toISOString().slice(0, 10),
      description: ''
    };
  }
}
