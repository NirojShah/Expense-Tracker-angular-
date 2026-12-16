import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ExpenseService, ExpenseResponse, ExpenseCreateRequest } from '../../services/expense.service';
import { CategoryService, CategoryResponse } from '../../services/category.service';
import { AuthService } from '../../services/auth.service';
import { HasPermissionDirective } from '../../directives/has-permission.directive';

@Component({
  selector: 'app-all-expenses',
  standalone: true,
  imports: [CommonModule, FormsModule, HasPermissionDirective],
  templateUrl: './all-expenses.html',
  styleUrl: './all-expenses.css',
})
export class AllExpenses implements OnInit {
  private expenseService = inject(ExpenseService);
  private categoryService = inject(CategoryService);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  expenses: ExpenseResponse[] = [];
  categories: CategoryResponse[] = [];
  isLoading = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;

  searchTerm = '';
  selectedCategoryId = '';
  selectedUserId = '';
  page = 1;
  readonly pageSize = 8;

  showModal = false;
  viewingExpense: ExpenseResponse | null = null;
  editingExpenseId: number | null = null;
  isSaving = false;
  formModel: ExpenseCreateRequest = this.emptyForm();

  get isAdmin(): boolean {
    return this.authService.isAdmin();
  }

  get distinctUsers(): { id: number; name: string }[] {
    const map = new Map<number, string>();
    for (const e of this.expenses) {
      map.set(e.userId, e.userFullName || `User #${e.userId}`);
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }

  get filteredExpenses(): ExpenseResponse[] {
    const q = this.searchTerm.trim().toLowerCase();
    return this.expenses.filter(e => {
      const matchesSearch = !q
        || e.title.toLowerCase().includes(q)
        || (e.categoryName || '').toLowerCase().includes(q)
        || (e.userFullName || '').toLowerCase().includes(q);
      const matchesCategory = !this.selectedCategoryId
        || e.categoryId === Number(this.selectedCategoryId);
      const matchesUser = !this.selectedUserId
        || e.userId === Number(this.selectedUserId);
      return matchesSearch && matchesCategory && matchesUser;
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
    this.loadData();
  }

  loadData(): void {
    this.isLoading = true;
    this.expenseService.getAll().subscribe({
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

    this.categoryService.getAll(this.isAdmin ? 'all' : 'my').subscribe({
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
