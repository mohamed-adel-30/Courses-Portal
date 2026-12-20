import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';
import { BrandLogoComponent } from '../../shared/components/brand-logo/brand-logo.component';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, BrandLogoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.css',
})
export class MainLayoutComponent {
  protected readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly mobileMenuOpen = signal(false);
  protected readonly searchQuery = signal('');

  protected readonly userInitials = computed(() => {
    const user = this.authService.currentUser();
    if (!user) {
      return '';
    }
    const first = user.firstName?.charAt(0) ?? '';
    const last = user.lastName?.charAt(0) ?? '';
    return `${first}${last}`.toUpperCase() || user.username.slice(0, 2).toUpperCase();
  });

  protected readonly userFullName = computed(() => {
    const user = this.authService.currentUser();
    if (!user) {
      return '';
    }
    return `${user.firstName} ${user.lastName}`.trim() || user.username;
  });

  protected readonly currentYear = new Date().getFullYear();

  protected readonly footerCategories = [
    { label: 'Development', slug: 'development' },
    { label: 'Business', slug: 'business' },
    { label: 'Design', slug: 'design' },
    { label: 'IT & Software', slug: 'it-software' },
  ];

  protected onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchQuery.set(target.value);
  }

  protected onSearchSubmit(event: Event): void {
    event.preventDefault();
    const query = this.searchQuery().trim();
    this.mobileMenuOpen.set(false);
    void this.router.navigate(['/courses'], {
      queryParams: query ? { search: query } : {},
    });
  }

  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  protected onLogout(): void {
    this.mobileMenuOpen.set(false);
    this.authService.logout();
  }
}
