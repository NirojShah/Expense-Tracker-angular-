import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AllExpenses } from './all-expenses';

describe('AllExpenses', () => {
  let component: AllExpenses;
  let fixture: ComponentFixture<AllExpenses>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AllExpenses],
    }).compileComponents();

    fixture = TestBed.createComponent(AllExpenses);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
