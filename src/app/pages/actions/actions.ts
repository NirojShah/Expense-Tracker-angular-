import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService, ActionDto } from '../../services/admin.service';

@Component({
  selector: 'app-actions',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './actions.html',
  styleUrl: './actions.css',
})
export class Actions implements OnInit {
  private adminService = inject(AdminService);
  private cdr = inject(ChangeDetectorRef);

  actions: ActionDto[] = [];
  isLoading = false;
  searchTerm = '';
  errorMessage: string | null = null;
  successMessage: string | null = null;

  showModal = false;
  editingId: number | null = null;
  isSaving = false;
  formModel = { actionName: '', description: '' };

  get filteredActions(): ActionDto[] {
    const q = this.searchTerm.trim().toLowerCase();
    if (!q) return this.actions;
    return this.actions.filter(
      a => a.actionName.toLowerCase().includes(q) || a.actionKey.toLowerCase().includes(q)
    );
  }

  ngOnInit(): void {
    this.loadActions();
  }

  loadActions(): void {
    this.isLoading = true;
    this.adminService.getActions().subscribe({
      next: (data) => {
        this.actions = data;
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to load actions.';
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  openCreateModal(): void {
    this.editingId = null;
    this.formModel = { actionName: '', description: '' };
    this.errorMessage = null;
    this.showModal = true;
  }

  openEditModal(act: ActionDto): void {
    this.editingId = act.id;
    this.formModel = { actionName: act.actionName, description: act.description || '' };
    this.errorMessage = null;
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
  }

  saveAction(): void {
    if (!this.formModel.actionName.trim()) {
      this.errorMessage = 'Action name is required.';
      return;
    }

    this.isSaving = true;
    this.errorMessage = null;
    this.successMessage = null;

    const op$ = this.editingId
      ? this.adminService.updateAction(this.editingId, this.formModel)
      : this.adminService.createAction(this.formModel);

    op$.subscribe({
      next: () => {
        this.isSaving = false;
        this.showModal = false;
        this.successMessage = this.editingId ? 'Action updated.' : 'Action created.';
        this.cdr.markForCheck();
        this.loadActions();
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMessage = err?.error?.message || 'Failed to save action.';
        this.cdr.markForCheck();
      }
    });
  }

  deleteAction(act: ActionDto): void {
    if (!confirm(`Delete action "${act.actionKey}"?`)) return;
    this.errorMessage = null;
    this.successMessage = null;

    this.adminService.deleteAction(act.id).subscribe({
      next: () => {
        this.successMessage = 'Action deleted.';
        this.cdr.markForCheck();
        this.loadActions();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to delete action.';
        this.cdr.markForCheck();
      }
    });
  }
}
