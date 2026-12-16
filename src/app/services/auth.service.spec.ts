import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';

function makeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(AuthService);
  });

  it('recognizes ROLE_ADMIN from JWT claims', () => {
    const token = makeJwt({
      sub: 'admin@expensetracker.com',
      roles: ['ROLE_ADMIN'],
      exp: Math.floor(Date.now() / 1000) + 3600
    });
    localStorage.setItem('jwt_token', token);

    expect(service.isAuthenticated()).toBe(true);
    expect(service.getRoles()).toContain('ROLE_ADMIN');
    expect(service.isAdmin()).toBe(true);
  });

  it('treats expired JWT as unauthenticated and clears session', () => {
    const expiredToken = makeJwt({
      sub: 'user@expensetracker.com',
      roles: ['ROLE_USER'],
      exp: Math.floor(Date.now() / 1000) - 60
    });
    localStorage.setItem('jwt_token', expiredToken);

    expect(service.isAuthenticated()).toBe(false);
    expect(localStorage.getItem('jwt_token')).toBeNull();
  });
});
