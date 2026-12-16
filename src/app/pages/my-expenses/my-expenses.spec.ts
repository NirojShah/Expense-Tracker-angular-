import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { MyExpenses } from './my-expenses';

describe('MyExpenses', () => {
  let component: MyExpenses;
  let fixture: ComponentFixture<MyExpenses>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MyExpenses],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    fixture = TestBed.createComponent(MyExpenses);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
