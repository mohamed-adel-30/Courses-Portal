import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormField, email, form, required, submit } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';

interface LoginFormModel {
  email: string;
  password: string;
  rememberMe: boolean;
}

@Component({
  selector: 'app-login',
  imports: [FormField, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly isMockMode = environment.useMockData;
  protected readonly showPassword = signal(false);
  protected readonly serverError = signal<string | null>(null);

  protected readonly loginModel = signal<LoginFormModel>({
    email: '',
    password: '',
    rememberMe: false,
  });

  protected readonly loginForm = form(this.loginModel, (path) => {
    required(path.email, { message: 'Email is required.' });
    email(path.email, { message: 'Please enter a valid email address.' });
    required(path.password, { message: 'Password is required.' });
  });

  protected togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
  }

  protected fillDemoCredentials(): void {
    this.serverError.set(null);
    this.loginModel.set({
      email: 'student@etutor.com',
      password: 'Password123!',
      rememberMe: true,
    });
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.serverError.set(null);

    await submit(this.loginForm, async () => {
      try {
        const { email: userEmail, password } = this.loginModel();
        await firstValueFrom(
          this.authService.login({ email: userEmail, password })
        );

        const returnUrl =
          this.route.snapshot.queryParamMap.get('returnUrl') || '/';
        await this.router.navigateByUrl(returnUrl);
      } catch (err: unknown) {
        const message =
          (err as { error?: { message?: string } })?.error?.message ??
          'Login failed. Please try again.';
        this.serverError.set(message);
      }
      return undefined;
    });
  }
}
