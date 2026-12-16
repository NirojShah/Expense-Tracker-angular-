import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ApiResponse<T> {
  status: string;
  message: string;
  data: T;
}

export interface AdminUserResponse {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  active: boolean;
  roles: string[];
  createdAt: string;
}

export interface RoleDto {
  id: number;
  roleKey: string;
  description: string;
  userCount: number;
  permissions: string[];
  resourceActionIds: number[];
}

export interface ResourceDto {
  id: number;
  resourceName: string;
  resourceKey: string;
  parentId?: number | null;
  displayOrder: number;
  resourceType: 'MENU' | 'ACTION' | 'API' | 'BUTTON' | 'MODULE' | string;
  path?: string;
  active: boolean;
}

export interface ActionDto {
  id: number;
  actionName: string;
  actionKey: string;
  description?: string;
  active: boolean;
}

export interface PermissionDto {
  id: number;
  resourceId: number;
  resourceKey: string;
  resourceName: string;
  actionId: number;
  actionKey: string;
  actionName: string;
  permissionKey: string;
}

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private http = inject(HttpClient);
  private baseUrl = environment.apiUrl;

  // Users
  getUsers(): Observable<AdminUserResponse[]> {
    return this.http.get<AdminUserResponse[]>(`${this.baseUrl}/users`);
  }

  updateUserStatus(id: number, active: boolean): Observable<AdminUserResponse> {
    return this.http.put<AdminUserResponse>(`${this.baseUrl}/users/${id}/status`, { active });
  }

  updateUserRoles(id: number, roleKeys: string[]): Observable<AdminUserResponse> {
    return this.http.put<AdminUserResponse>(`${this.baseUrl}/users/${id}/roles`, { roleKeys });
  }

  // Roles
  getRoles(): Observable<RoleDto[]> {
    return this.http.get<ApiResponse<RoleDto[]>>(`${this.baseUrl}/api/role`).pipe(
      map(res => res.data || [])
    );
  }

  createRole(payload: { roleKey: string; description?: string }): Observable<RoleDto> {
    return this.http.post<ApiResponse<RoleDto>>(`${this.baseUrl}/api/role/create`, payload).pipe(
      map(res => res.data)
    );
  }

  updateRole(id: number, payload: { roleKey: string; description?: string }): Observable<RoleDto> {
    return this.http.put<ApiResponse<RoleDto>>(`${this.baseUrl}/api/role/${id}`, payload).pipe(
      map(res => res.data)
    );
  }

  deleteRole(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.baseUrl}/api/role/${id}`).pipe(
      map(() => void 0)
    );
  }

  assignRolePermissions(roleId: number, resourceActionIds: number[]): Observable<RoleDto> {
    return this.http.put<ApiResponse<RoleDto>>(`${this.baseUrl}/api/role/${roleId}/permissions`, {
      resourceActionIds
    }).pipe(map(res => res.data));
  }

  // Resources
  getResources(): Observable<ResourceDto[]> {
    return this.http.get<ApiResponse<ResourceDto[]>>(`${this.baseUrl}/api/v1/resources`).pipe(
      map(res => res.data || [])
    );
  }

  createResource(payload: {
    resourceName: string;
    displayOrder: number;
    path?: string;
    resourceType: string;
    parentId?: number | null;
  }): Observable<ResourceDto> {
    return this.http.post<ApiResponse<ResourceDto>>(`${this.baseUrl}/api/v1/resources`, payload).pipe(
      map(res => res.data)
    );
  }

  updateResource(
    id: number,
    payload: {
      resourceName: string;
      displayOrder: number;
      path?: string;
      resourceType: string;
      parentId?: number | null;
    }
  ): Observable<ResourceDto> {
    return this.http.put<ApiResponse<ResourceDto>>(`${this.baseUrl}/api/v1/resources/${id}`, payload).pipe(
      map(res => res.data)
    );
  }

  deleteResource(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.baseUrl}/api/v1/resources/${id}`).pipe(
      map(() => void 0)
    );
  }

  // Actions
  getActions(): Observable<ActionDto[]> {
    return this.http.get<ApiResponse<ActionDto[]>>(`${this.baseUrl}/api/actions`).pipe(
      map(res => res.data || [])
    );
  }

  createAction(payload: { actionName: string; description?: string }): Observable<ActionDto> {
    return this.http.post<ApiResponse<ActionDto>>(`${this.baseUrl}/api/actions`, payload).pipe(
      map(res => res.data)
    );
  }

  updateAction(id: number, payload: { actionName: string; description?: string }): Observable<ActionDto> {
    return this.http.put<ApiResponse<ActionDto>>(`${this.baseUrl}/api/actions/${id}`, payload).pipe(
      map(res => res.data)
    );
  }

  deleteAction(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.baseUrl}/api/actions/${id}`).pipe(
      map(() => void 0)
    );
  }

  // Permissions (ResourceActions)
  getPermissions(): Observable<PermissionDto[]> {
    return this.http.get<ApiResponse<PermissionDto[]>>(`${this.baseUrl}/api/permissions`).pipe(
      map(res => res.data || [])
    );
  }

  createPermissions(resourceId: number, actionIds: number[]): Observable<PermissionDto[]> {
    return this.http.post<ApiResponse<PermissionDto[]>>(`${this.baseUrl}/api/permissions`, {
      resourceId,
      actionIds
    }).pipe(map(res => res.data || []));
  }

  deletePermission(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.baseUrl}/api/permissions/${id}`).pipe(
      map(() => void 0)
    );
  }
}
