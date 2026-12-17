import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { NotificationCenterService } from './notification.service';
import { environment } from '../../environments/environment';

describe('NotificationCenterService', () => {
  let service: NotificationCenterService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(NotificationCenterService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    service.stopRealtime();
    httpMock.verify();
    localStorage.clear();
  });

  it('should load notifications and compute unread count', () => {
    let unread = -1;
    service.unreadCount$.subscribe(val => (unread = val));

    service.loadNotifications().subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/api/notifications`);
    expect(req.request.method).toBe('GET');
    req.flush([
      {
        id: 1,
        alertType: 'TEST_PUSH',
        title: 'Test',
        message: 'Body',
        severity: 'INFO',
        read: false,
        createdAt: new Date().toISOString()
      },
      {
        id: 2,
        alertType: 'EXPENSE_CREATED',
        title: 'Coffee',
        message: '$5',
        severity: 'SUCCESS',
        read: true,
        createdAt: new Date().toISOString()
      }
    ]);

    expect(unread).toBe(1);
  });

  it('should mark notification read and mark all read', () => {
    service.loadNotifications().subscribe();
    httpMock.expectOne(`${environment.apiUrl}/api/notifications`).flush([
      {
        id: 10,
        alertType: 'HIGH_EXPENSE_ALERT',
        title: 'Flight',
        message: '$900',
        severity: 'WARNING',
        read: false,
        createdAt: new Date().toISOString()
      }
    ]);

    let unread = -1;
    service.unreadCount$.subscribe(val => (unread = val));

    service.markAsRead(10).subscribe();
    const readReq = httpMock.expectOne(`${environment.apiUrl}/api/notifications/10/read`);
    expect(readReq.request.method).toBe('PATCH');
    readReq.flush({
      id: 10,
      alertType: 'HIGH_EXPENSE_ALERT',
      title: 'Flight',
      message: '$900',
      severity: 'WARNING',
      read: true,
      createdAt: new Date().toISOString()
    });
    expect(unread).toBe(0);

    service.markAllAsRead().subscribe();
    const allReq = httpMock.expectOne(`${environment.apiUrl}/api/notifications/mark-all-read`);
    expect(allReq.request.method).toBe('POST');
    allReq.flush({ updated: 0 });
  });
});
