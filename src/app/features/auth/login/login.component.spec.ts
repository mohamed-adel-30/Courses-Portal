import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { AuthService } from '../../../core/services/auth.service';
import { LoginComponent } from './login.component';

describe('LoginComponent (Signal Forms)', () => {
  const authServiceMock = {
    login: vi.fn(),
  };

  beforeEach(async () => {
    authServiceMock.login.mockReset();

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
      ],
    }).compileComponents();
  });

  it('should show required validation errors when submitting empty form', async () => {
    const fixture = TestBed.createComponent(LoginComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const formEl = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    formEl.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(authServiceMock.login).not.toHaveBeenCalled();
    expect(component['loginForm'].email().invalid()).toBe(true);
    expect(component['loginForm'].password().invalid()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Email is required.');
    expect(fixture.nativeElement.textContent).toContain('Password is required.');
  });

  it('should reject invalid email format', async () => {
    const fixture = TestBed.createComponent(LoginComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component['loginModel'].set({
      email: 'not-an-email',
      password: 'Password123!',
      rememberMe: false,
    });
    fixture.detectChanges();

    const errors = component['loginForm'].email().errors();
    expect(errors.some((e) => e.message === 'Please enter a valid email address.')).toBe(true);
  });

  it('should call AuthService.login and navigate on valid submit', async () => {
    authServiceMock.login.mockReturnValue(
      of({
        token: 'jwt-123',
        user: {
          id: '1',
          firstName: 'Test',
          lastName: 'User',
          username: 'tuser',
          email: 'student@etutor.com',
        },
      })
    );

    const fixture = TestBed.createComponent(LoginComponent);
    const component = fixture.componentInstance;
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    component['loginModel'].set({
      email: 'student@etutor.com',
      password: 'Password123!',
      rememberMe: true,
    });
    fixture.detectChanges();

    await component['onSubmit'](new Event('submit'));
    await fixture.whenStable();

    expect(authServiceMock.login).toHaveBeenCalledWith({
      email: 'student@etutor.com',
      password: 'Password123!',
    });
    expect(navigateSpy).toHaveBeenCalledWith('/');
  });

  it('should display server error message when login fails', async () => {
    authServiceMock.login.mockReturnValue(
      throwError(() => ({ error: { message: 'Invalid email address or password.' } }))
    );

    const fixture = TestBed.createComponent(LoginComponent);
    const component = fixture.componentInstance;

    component['loginModel'].set({
      email: 'wrong@etutor.com',
      password: 'wrong',
      rememberMe: false,
    });
    fixture.detectChanges();

    await component['onSubmit'](new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component['serverError']()).toBe('Invalid email address or password.');
    expect(fixture.nativeElement.textContent).toContain('Invalid email address or password.');
  });
});
