import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import {
  AdminService,
  RoleDto,
  ResourceDto,
  ActionDto,
  PermissionDto
} from '../../services/admin.service';

@Component({
  selector: 'app-permissions',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './permissions.html',
  styleUrl: './permissions.css',
})
export class Permissions implements OnInit {
  private adminService = inject(AdminService);
  private cdr = inject(ChangeDetectorRef);

  roles: RoleDto[] = [];
  resources: ResourceDto[] = [];
  actions: ActionDto[] = [];
  permissions: PermissionDto[] = [];

  selectedRoleId: number | null = null;
  selectedPermissionIds = new Set<number>();

  isLoading = false;
  isSaving = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.isLoading = true;
    forkJoin({
      roles: this.adminService.getRoles(),
      resources: this.adminService.getResources(),
      actions: this.adminService.getActions(),
      permissions: this.adminService.getPermissions()
    }).subscribe({
      next: ({ roles, resources, actions, permissions }) => {
        this.roles = roles;
        this.resources = resources;
        this.actions = actions;
        this.permissions = permissions;

        if (!this.selectedRoleId && roles.length > 0) {
          this.selectedRoleId = roles[0].id;
        }
        this.syncSelectedRole();
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to load RBAC matrix.';
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  onRoleChange(): void {
    this.successMessage = null;
    this.errorMessage = null;
    this.syncSelectedRole();
  }

  syncSelectedRole(): void {
    const role = this.roles.find(r => r.id === Number(this.selectedRoleId));
    this.selectedPermissionIds = new Set<number>(role?.resourceActionIds || []);
  }

  findPermission(resourceId: number, actionId: number): PermissionDto | undefined {
    return this.permissions.find(p => p.resourceId === resourceId && p.actionId === actionId);
  }

  isChecked(resourceId: number, actionId: number): boolean {
    const perm = this.findPermission(resourceId, actionId);
    return perm ? this.selectedPermissionIds.has(perm.id) : false;
  }

  toggleCell(resourceId: number, actionId: number): void {
    const existing = this.findPermission(resourceId, actionId);
    if (existing) {
      if (this.selectedPermissionIds.has(existing.id)) {
        this.selectedPermissionIds.delete(existing.id);
      } else {
        this.selectedPermissionIds.add(existing.id);
      }
      return;
    }

    // Create the ResourceAction mapping on the fly and select it
    this.adminService.createPermissions(resourceId, [actionId]).subscribe({
      next: (created) => {
        for (const p of created) {
          if (!this.permissions.some(ep => ep.id === p.id)) {
            this.permissions = [...this.permissions, p];
          }
          this.selectedPermissionIds.add(p.id);
        }
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to map resource permission.';
        this.cdr.markForCheck();
      }
    });
  }

  saveChanges(): void {
    if (!this.selectedRoleId) return;
    this.isSaving = true;
    this.errorMessage = null;
    this.successMessage = null;

    this.adminService
      .assignRolePermissions(Number(this.selectedRoleId), Array.from(this.selectedPermissionIds))
      .subscribe({
        next: (updatedRole) => {
          this.roles = this.roles.map(r => (r.id === updatedRole.id ? updatedRole : r));
          this.syncSelectedRole();
          this.isSaving = false;
          this.successMessage = `Permissions saved for ${updatedRole.roleKey}.`;
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.isSaving = false;
          this.errorMessage = err?.error?.message || 'Failed to save permissions.';
          this.cdr.markForCheck();
        }
      });
  }
}
