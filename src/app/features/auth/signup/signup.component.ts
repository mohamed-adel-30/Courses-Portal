import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  FormField,
  email,
  form,
  minLength,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { AuthService, extractApiErrorMessage } from '../../../core/services/auth.service';

interface SignupFormModel {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
}

@Component({
  selector: 'app-signup',
  imports: [FormField, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './signup.component.html',
  styleUrl: './signup.component.css',
})
export class SignupComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly showPassword = signal(false);
  protected readonly showConfirmPassword = signal(false);
  protected readonly serverError = signal<string | null>(null);

  protected readonly signupModel = signal<SignupFormModel>({
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });

  protected readonly signupForm = form(this.signupModel, (path) => {
    required(path.firstName, { message: 'First name is required.' });
    required(path.lastName, { message: 'Last name is required.' });
    required(path.username, { message: 'Username is required.' });
    minLength(path.username, 3, {
      message: 'Username must be at least 3 characters.',
    });
    required(path.email, { message: 'Email is required.' });
    email(path.email, { message: 'Please enter a valid email address.' });
    required(path.password, { message: 'Password is required.' });
    minLength(path.password, 6, {
      message: 'Password must be at least 6 characters.',
    });
    required(path.confirmPassword, { message: 'Please confirm your password.' });
    validate(path.confirmPassword, ({ value, valueOf }) => {
      const confirm = value();
      const pwd = valueOf(path.password);
      return confirm && confirm !== pwd
        ? { kind: 'passwordMismatch', message: 'Passwords do not match.' }
        : null;
    });
    required(path.acceptTerms, {
      message: 'You must agree to the Terms & Conditions.',
    });
  });

  protected togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
  }

  protected toggleConfirmPasswordVisibility(): void {
    this.showConfirmPassword.update((visible) => !visible);
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.serverError.set(null);

    await submit(this.signupForm, async () => {
      try {
        const {
          firstName,
          lastName,
          username,
          email: userEmail,
          password,
          confirmPassword,
          acceptTerms,
        } = this.signupModel();

        await firstValueFrom(
          this.authService.register({
            firstName,
            lastName,
            username,
            email: userEmail,
            password,
            confirmPassword,
            acceptTerms,
          })
        );

        await this.router.navigate(['/']);
      } catch (err: unknown) {
        this.serverError.set(
          extractApiErrorMessage(err, 'Registration failed. Please try again.')
        );
      }
      return undefined;
    });
  }
}
