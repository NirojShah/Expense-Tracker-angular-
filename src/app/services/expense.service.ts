import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ExpenseResponse {
  id: number;
  title: string;
  amount: number;
  expenseDate: string;
  description: string;
  categoryId: number;
  categoryName: string;
  userId: number;
  userFullName?: string;
  createdAt: string;
}

export interface ExpenseCreateRequest {
  title: string;
  amount: number;
  categoryId: number;
  expenseDate: string;
  description?: string;
}

export interface MonthlyTrendItem {
  month: string;
  amount: number;
}

export interface CategoryBreakdownItem {
  categoryName: string;
  amount: number;
  percentage: number;
}

export interface ExpenseSummaryResponse {
  totalAmount: number;
  expenseCount: number;
  categoryCount: number;
  monthlyTrend: MonthlyTrendItem[];
  categoryBreakdown: CategoryBreakdownItem[];
}

@Injectable({
  providedIn: 'root'
})
export class ExpenseService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/expenses`;

  getAll(): Observable<ExpenseResponse[]> {
    return this.http.get<ExpenseResponse[]>(this.apiUrl);
  }

  getMyExpenses(): Observable<ExpenseResponse[]> {
    return this.http.get<ExpenseResponse[]>(`${this.apiUrl}/my`);
  }

  getSummary(scope: 'my' | 'all' = 'my'): Observable<ExpenseSummaryResponse> {
    return this.http.get<ExpenseSummaryResponse>(`${this.apiUrl}/summary`, {
      params: { scope }
    });
  }

  getById(id: number): Observable<ExpenseResponse> {
    return this.http.get<ExpenseResponse>(`${this.apiUrl}/${id}`);
  }

  create(expense: ExpenseCreateRequest): Observable<ExpenseResponse> {
    return this.http.post<ExpenseResponse>(this.apiUrl, expense);
  }

  update(id: number, expense: ExpenseCreateRequest): Observable<ExpenseResponse> {
    return this.http.put<ExpenseResponse>(`${this.apiUrl}/${id}`, expense);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
