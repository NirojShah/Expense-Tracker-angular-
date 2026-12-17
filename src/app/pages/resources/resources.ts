import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService, ResourceDto } from '../../services/admin.service';

@Component({
  selector: 'app-resources',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './resources.html',
  styleUrl: './resources.css',
})
export class Resources implements OnInit {
  private adminService = inject(AdminService);
  private cdr = inject(ChangeDetectorRef);

  resources: ResourceDto[] = [];
  isLoading = false;
  searchTerm = '';
  errorMessage: string | null = null;
  successMessage: string | null = null;

  showModal = false;
  editingId: number | null = null;
  isSaving = false;
  formModel = {
    resourceName: '',
    displayOrder: 1,
    path: '',
    resourceType: 'MENU',
    parentId: null as number | null
  };

  get filteredResources(): ResourceDto[] {
    const q = this.searchTerm.trim().toLowerCase();
    if (!q) return this.resources;
    return this.resources.filter(
      r => r.resourceName.toLowerCase().includes(q) || r.resourceKey.toLowerCase().includes(q)
    );
  }

  ngOnInit(): void {
    this.loadResources();
  }

  loadResources(): void {
    this.isLoading = true;
    this.adminService.getResources().subscribe({
      next: (data) => {
        this.resources = data;
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to load resources.';
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  openCreateModal(): void {
    this.editingId = null;
    this.formModel = {
      resourceName: '',
      displayOrder: this.resources.length + 1,
      path: '',
      resourceType: 'MENU',
      parentId: null
    };
    this.errorMessage = null;
    this.showModal = true;
  }

  openEditModal(res: ResourceDto): void {
    this.editingId = res.id;
    this.formModel = {
      resourceName: res.resourceName,
      displayOrder: res.displayOrder || 1,
      path: res.path || '',
      resourceType: res.resourceType || 'MENU',
      parentId: res.parentId ?? null
    };
    this.errorMessage = null;
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
  }

  saveResource(): void {
    if (!this.formModel.resourceName.trim()) {
      this.errorMessage = 'Resource name is required.';
      return;
    }

    this.isSaving = true;
    this.errorMessage = null;
    this.successMessage = null;

    const payload = {
      ...this.formModel,
      displayOrder: Number(this.formModel.displayOrder),
      parentId: this.formModel.parentId ? Number(this.formModel.parentId) : null
    };

    const op$ = this.editingId
      ? this.adminService.updateResource(this.editingId, payload)
      : this.adminService.createResource(payload);

    op$.subscribe({
      next: () => {
        this.isSaving = false;
        this.showModal = false;
        this.successMessage = this.editingId ? 'Resource updated.' : 'Resource created.';
        this.cdr.markForCheck();
        this.loadResources();
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMessage = err?.error?.message || 'Failed to save resource.';
        this.cdr.markForCheck();
      }
    });
  }

  deleteResource(res: ResourceDto): void {
    if (!confirm(`Delete resource "${res.resourceKey}"?`)) return;
    this.errorMessage = null;
    this.successMessage = null;

    this.adminService.deleteResource(res.id).subscribe({
      next: () => {
        this.successMessage = 'Resource deleted.';
        this.cdr.markForCheck();
        this.loadResources();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to delete resource.';
        this.cdr.markForCheck();
      }
    });
  }
}
