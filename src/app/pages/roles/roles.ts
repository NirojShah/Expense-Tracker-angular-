import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService, RoleDto } from '../../services/admin.service';

@Component({
  selector: 'app-roles',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './roles.html',
  styleUrl: './roles.css',
})
export class Roles implements OnInit {
  private adminService = inject(AdminService);
  private cdr = inject(ChangeDetectorRef);

  roles: RoleDto[] = [];
  isLoading = false;
  searchTerm = '';
  errorMessage: string | null = null;
  successMessage: string | null = null;

  showModal = false;
  editingRoleId: number | null = null;
  formModel = { roleKey: '', description: '' };
  isSaving = false;

  get filteredRoles(): RoleDto[] {
    const q = this.searchTerm.trim().toLowerCase();
    if (!q) return this.roles;
    return this.roles.filter(
      r => r.roleKey.toLowerCase().includes(q) || (r.description || '').toLowerCase().includes(q)
    );
  }

  ngOnInit(): void {
    this.loadRoles();
  }

  loadRoles(): void {
    this.isLoading = true;
    this.adminService.getRoles().subscribe({
      next: (data) => {
        this.roles = data;
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to load roles.';
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  isSystemRole(roleKey: string): boolean {
    return roleKey === 'ROLE_ADMIN' || roleKey === 'ROLE_USER';
  }

  openCreateModal(): void {
    this.editingRoleId = null;
    this.formModel = { roleKey: 'ROLE_', description: '' };
    this.errorMessage = null;
    this.showModal = true;
  }

  openEditModal(role: RoleDto): void {
    this.editingRoleId = role.id;
    this.formModel = { roleKey: role.roleKey, description: role.description || '' };
    this.errorMessage = null;
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
  }

  saveRole(): void {
    if (!this.formModel.roleKey.trim()) {
      this.errorMessage = 'Role key is required.';
      return;
    }

    this.isSaving = true;
    this.errorMessage = null;
    this.successMessage = null;

    const op$ = this.editingRoleId
      ? this.adminService.updateRole(this.editingRoleId, this.formModel)
      : this.adminService.createRole(this.formModel);

    op$.subscribe({
      next: () => {
        this.isSaving = false;
        this.showModal = false;
        this.successMessage = this.editingRoleId ? 'Role updated.' : 'Role created.';
        this.cdr.markForCheck();
        this.loadRoles();
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMessage = err?.error?.message || 'Failed to save role.';
        this.cdr.markForCheck();
      }
    });
  }

  deleteRole(role: RoleDto): void {
    if (!confirm(`Delete role "${role.roleKey}"?`)) return;
    this.errorMessage = null;
    this.successMessage = null;

    this.adminService.deleteRole(role.id).subscribe({
      next: () => {
        this.successMessage = 'Role deleted.';
        this.cdr.markForCheck();
        this.loadRoles();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to delete role.';
        this.cdr.markForCheck();
      }
    });
  }
}
