import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService, UserProfileResponse } from '../../services/auth.service';
import { ExpenseService } from '../../services/expense.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class Profile implements OnInit {
  private authService = inject(AuthService);
  private expenseService = inject(ExpenseService);
  private cdr = inject(ChangeDetectorRef);

  profile: UserProfileResponse | null = null;
  fullName = '';
  phone = '';
  currentPassword = '';
  newPassword = '';

  expenseCount = 0;
  totalAmount = 0;
  isLoading = false;
  isSaving = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;

  get initials(): string {
    return this.authService.getInitials();
  }

  ngOnInit(): void {
    this.loadProfile();
    this.expenseService.getSummary('my').subscribe({
      next: (summary) => {
        this.expenseCount = summary.expenseCount || 0;
        this.totalAmount = Number(summary.totalAmount || 0);
        this.cdr.markForCheck();
      },
      error: () => {}
    });
  }

  loadProfile(): void {
    this.isLoading = true;
    this.authService.getProfile().subscribe({
      next: (data) => {
        this.profile = data;
        this.fullName = data.fullName;
        this.phone = data.phone;
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to load profile.';
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  saveProfile(): void {
    this.errorMessage = null;
    this.successMessage = null;

    if (!this.fullName.trim()) {
      this.errorMessage = 'Full name cannot be empty.';
      return;
    }

    if (this.newPassword.trim() && !this.currentPassword.trim()) {
      this.errorMessage = 'Enter your current password to set a new password.';
      return;
    }

    this.isSaving = true;

    const payload: Record<string, string> = {
      fullName: this.fullName.trim(),
      phone: this.phone.trim(),
    };

    if (this.newPassword.trim()) {
      payload['currentPassword'] = this.currentPassword;
      payload['newPassword'] = this.newPassword.trim();
    }

    this.authService.updateProfile(payload).subscribe({
      next: (updated) => {
        this.profile = updated;
        this.currentPassword = '';
        this.newPassword = '';
        this.isSaving = false;
        this.successMessage = 'Profile updated successfully.';
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isSaving = false;
        const fieldErrors = err?.error?.fieldErrors;
        if (fieldErrors) {
          this.errorMessage = Object.values(fieldErrors).join(' ');
        } else {
          this.errorMessage = err?.error?.message || 'Failed to update profile.';
        }
        this.cdr.markForCheck();
      }
    });
  }
}
