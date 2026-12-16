import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { RouterModule, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService, UserSession } from '../../services/auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterModule, CommonModule, FormsModule],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  currentUser: UserSession | null = null;
  searchQuery = '';

  ngOnInit(): void {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.cdr.markForCheck();
    });
    if (this.authService.isAuthenticated() && !this.currentUser) {
      this.authService.getProfile().subscribe({ error: () => {} });
    }
  }

  get displayName(): string {
    return this.currentUser?.fullName || this.currentUser?.email || 'User';
  }

  get initials(): string {
    return this.authService.getInitials();
  }

  onSearchSubmit(): void {
    const q = this.searchQuery.trim();
    if (!q) return;
    this.router.navigate(['/my-expenses'], { queryParams: { q } });
  }

  logout(): void {
    this.authService.logout().subscribe({
      complete: () => this.router.navigate(['/login'])
    });
  }
}
