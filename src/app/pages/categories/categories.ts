import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CategoryService, CategoryResponse, CategoryCreateRequest } from '../../services/category.service';
import { AuthService } from '../../services/auth.service';
import { HasPermissionDirective } from '../../directives/has-permission.directive';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [CommonModule, FormsModule, HasPermissionDirective],
  templateUrl: './categories.html',
  styleUrl: './categories.css',
})
export class Categories implements OnInit {
  private categoryService = inject(CategoryService);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  categories: CategoryResponse[] = [];
  isLoading = false;
  searchTerm = '';
  errorMessage: string | null = null;
  successMessage: string | null = null;

  showModal = false;
  editingCategoryId: number | null = null;
  formModel: CategoryCreateRequest = { name: '', description: '' };
  isSaving = false;

  get isAdmin(): boolean {
    return this.authService.isAdmin();
  }

  get filteredCategories(): CategoryResponse[] {
    const q = this.searchTerm.trim().toLowerCase();
    if (!q) return this.categories;
    return this.categories.filter(
      c => c.name.toLowerCase().includes(q) || (c.description || '').toLowerCase().includes(q)
    );
  }

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.isLoading = true;
    const scope = this.isAdmin ? 'all' : 'my';
    this.categoryService.getAll(scope).subscribe({
      next: (data) => {
        this.categories = data;
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to load categories.';
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  openCreateModal(): void {
    this.editingCategoryId = null;
    this.formModel = { name: '', description: '' };
    this.errorMessage = null;
    this.showModal = true;
  }

  openEditModal(category: CategoryResponse): void {
    this.editingCategoryId = category.id;
    this.formModel = { name: category.name, description: category.description || '' };
    this.errorMessage = null;
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
  }

  saveCategory(): void {
    if (!this.formModel.name.trim()) {
      this.errorMessage = 'Category name is required.';
      return;
    }

    this.isSaving = true;
    this.errorMessage = null;
    this.successMessage = null;

    const op$ = this.editingCategoryId
      ? this.categoryService.update(this.editingCategoryId, this.formModel)
      : this.categoryService.create(this.formModel);

    op$.subscribe({
      next: () => {
        this.isSaving = false;
        this.showModal = false;
        this.successMessage = this.editingCategoryId ? 'Category updated.' : 'Category created.';
        this.cdr.markForCheck();
        this.loadCategories();
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMessage = err?.error?.message || 'Failed to save category.';
        this.cdr.markForCheck();
      }
    });
  }

  deleteCategory(category: CategoryResponse): void {
    if (!confirm(`Delete category "${category.name}"?`)) return;
    this.errorMessage = null;
    this.successMessage = null;

    this.categoryService.delete(category.id).subscribe({
      next: () => {
        this.successMessage = 'Category deleted.';
        this.cdr.markForCheck();
        this.loadCategories();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Cannot delete category.';
        this.cdr.markForCheck();
      }
    });
  }
}
