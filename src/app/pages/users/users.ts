import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService, AdminUserResponse, RoleDto } from '../../services/admin.service';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './users.html',
  styleUrl: './users.css',
})
export class Users implements OnInit {
  private adminService = inject(AdminService);
  private cdr = inject(ChangeDetectorRef);

  users: AdminUserResponse[] = [];
  roles: RoleDto[] = [];
  isLoading = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;

  searchTerm = '';
  selectedRole = '';

  editingUser: AdminUserResponse | null = null;
  selectedRoleKeys: string[] = [];
  isSaving = false;

  get filteredUsers(): AdminUserResponse[] {
    const q = this.searchTerm.trim().toLowerCase();
    return this.users.filter(u => {
      const matchesSearch = !q
        || u.fullName.toLowerCase().includes(q)
        || u.email.toLowerCase().includes(q);
      const matchesRole = !this.selectedRole || (u.roles || []).includes(this.selectedRole);
      return matchesSearch && matchesRole;
    });
  }

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.isLoading = true;
    this.adminService.getUsers().subscribe({
      next: (data) => {
        this.users = data;
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to load users.';
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });

    this.adminService.getRoles().subscribe({
      next: (data) => {
        this.roles = data;
        this.cdr.markForCheck();
      },
      error: () => {}
    });
  }

  initials(name: string): string {
    const parts = (name || 'U').trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  toggleStatus(user: AdminUserResponse): void {
    this.errorMessage = null;
    this.successMessage = null;
    this.adminService.updateUserStatus(user.id, !user.active).subscribe({
      next: (updated) => {
        this.successMessage = `${updated.fullName} is now ${updated.active ? 'Active' : 'Inactive'}.`;
        this.cdr.markForCheck();
        this.loadData();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to update user status.';
        this.cdr.markForCheck();
      }
    });
  }

  openRoleModal(user: AdminUserResponse): void {
    this.editingUser = user;
    this.selectedRoleKeys = [...(user.roles || [])];
    this.errorMessage = null;
  }

  closeModal(): void {
    this.editingUser = null;
  }

  toggleRoleSelection(roleKey: string): void {
    if (this.selectedRoleKeys.includes(roleKey)) {
      this.selectedRoleKeys = this.selectedRoleKeys.filter(r => r !== roleKey);
    } else {
      this.selectedRoleKeys = [...this.selectedRoleKeys, roleKey];
    }
  }

  saveRoles(): void {
    if (!this.editingUser) return;
    if (this.selectedRoleKeys.length === 0) {
      this.errorMessage = 'Select at least one role.';
      return;
    }

    this.isSaving = true;
    this.errorMessage = null;
    this.successMessage = null;

    this.adminService.updateUserRoles(this.editingUser.id, this.selectedRoleKeys).subscribe({
      next: (updated) => {
        this.isSaving = false;
        this.editingUser = null;
        this.successMessage = `Updated roles for ${updated.fullName}.`;
        this.cdr.markForCheck();
        this.loadData();
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMessage = err?.error?.message || 'Failed to update roles.';
        this.cdr.markForCheck();
      }
    });
  }
}
