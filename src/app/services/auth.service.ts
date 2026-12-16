import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, catchError, finalize, of, tap } from 'rxjs';
import { environment } from '../../environments/environment';

export interface AuthResponse {
  token: string;
  tokenType?: string;
  expiresInMs?: number;
  userId: number;
  fullName: string;
  email: string;
  roles?: string[];
  permissions?: string[];
}

export interface UserSession {
  userId: number;
  fullName: string;
  email: string;
  roles: string[];
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  phone: string;
}

export interface UserProfileResponse {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  active: boolean;
  roles: string[];
  permissions: string[];
}

export interface UpdateProfileRequest {
  fullName?: string;
  phone?: string;
  currentPassword?: string;
  newPassword?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/auth`;

  private readonly TOKEN_KEY = 'jwt_token';
  private readonly PERMISSIONS_KEY = 'user_permissions';
  private readonly USER_KEY = 'user_session';

  private tokenSubject = new BehaviorSubject<string | null>(this.getToken());
  private permissionsSubject = new BehaviorSubject<string[]>(this.getStoredPermissions());
  private userSubject = new BehaviorSubject<UserSession | null>(this.getStoredUser());

  currentUser$ = this.userSubject.asObservable();

  login(credentials: { email: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, credentials).pipe(
      tap(response => this.storeAuthResponse(response))
    );
  }

  register(payload: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/register`, payload).pipe(
      tap(response => this.storeAuthResponse(response))
    );
  }

  logout(): Observable<void> {
    const token = this.getToken();
    const call$ = token
      ? this.http.post<void>(`${this.apiUrl}/logout`, {}).pipe(catchError(() => of(void 0)))
      : of(void 0);

    return call$.pipe(finalize(() => this.clearSession()));
  }

  clearSession(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.removeItem(this.TOKEN_KEY);
      localStorage.removeItem(this.PERMISSIONS_KEY);
      localStorage.removeItem(this.USER_KEY);
    }
    this.tokenSubject.next(null);
    this.permissionsSubject.next([]);
    this.userSubject.next(null);
  }

  getProfile(): Observable<UserProfileResponse> {
    return this.http.get<UserProfileResponse>(`${this.apiUrl}/me`).pipe(
      tap(profile => {
        this.setStoredUser({
          userId: profile.id,
          fullName: profile.fullName,
          email: profile.email,
          roles: profile.roles || []
        });
        if (profile.permissions) {
          this.setPermissions(profile.permissions);
        }
      })
    );
  }

  updateProfile(payload: UpdateProfileRequest): Observable<UserProfileResponse> {
    return this.http.put<UserProfileResponse>(`${this.apiUrl}/profile`, payload).pipe(
      tap(profile => {
        this.setStoredUser({
          userId: profile.id,
          fullName: profile.fullName,
          email: profile.email,
          roles: profile.roles || []
        });
        if (profile.permissions) {
          this.setPermissions(profile.permissions);
        }
      })
    );
  }

  getToken(): string | null {
    if (typeof window !== 'undefined' && window.localStorage) {
      return localStorage.getItem(this.TOKEN_KEY);
    }
    return null;
  }

  getCurrentUser(): UserSession | null {
    return this.userSubject.getValue();
  }

  getInitials(): string {
    const name = this.getCurrentUser()?.fullName?.trim();
    if (!name) return 'U';
    const parts = name.split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  getStoredPermissions(): string[] {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = localStorage.getItem(this.PERMISSIONS_KEY);
      if (stored) {
        try {
          return JSON.parse(stored);
        } catch {
          return [];
        }
      }
    }
    return [];
  }

  hasPermission(permission: string): boolean {
    const perms = this.permissionsSubject.getValue();
    return perms.includes(permission);
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) return false;

    const payload = this.decodePayload(token);
    if (!payload) {
      this.clearSession();
      return false;
    }

    if (typeof payload['exp'] === 'number' && Date.now() >= payload['exp'] * 1000) {
      this.clearSession();
      return false;
    }

    return true;
  }

  getRoles(): string[] {
    const token = this.getToken();
    if (token) {
      const payload = this.decodePayload(token);
      if (payload && Array.isArray(payload['roles'])) {
        return payload['roles'];
      }
    }
    return this.getCurrentUser()?.roles || [];
  }

  isAdmin(): boolean {
    return this.getRoles().includes('ROLE_ADMIN');
  }

  private storeAuthResponse(response: AuthResponse): void {
    if (response.token) {
      this.setToken(response.token);
    }
    const roles = response.roles || this.decodeRolesFromToken(response.token);
    this.setStoredUser({
      userId: response.userId,
      fullName: response.fullName,
      email: response.email,
      roles
    });
    this.setPermissions(response.permissions || []);
  }

  private setToken(token: string): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem(this.TOKEN_KEY, token);
    }
    this.tokenSubject.next(token);
  }

  private setPermissions(permissions: string[]): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem(this.PERMISSIONS_KEY, JSON.stringify(permissions));
    }
    this.permissionsSubject.next(permissions);
  }

  private getStoredUser(): UserSession | null {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = localStorage.getItem(this.USER_KEY);
      if (raw) {
        try {
          return JSON.parse(raw);
        } catch {
          return null;
        }
      }
    }
    return null;
  }

  private setStoredUser(user: UserSession): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    }
    this.userSubject.next(user);
  }

  private decodeRolesFromToken(token: string | undefined): string[] {
    if (!token) return [];
    const payload = this.decodePayload(token);
    return payload && Array.isArray(payload['roles']) ? payload['roles'] : [];
  }

  private decodePayload(token: string): Record<string, unknown> | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
      const decoded = atob(padded);
      return JSON.parse(decoded);
    } catch {
      return null;
    }
  }
}
