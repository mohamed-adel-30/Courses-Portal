import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { AuthService } from '../../../core/services/auth.service';
import { SignupComponent } from './signup.component';

describe('SignupComponent (Signal Forms)', () => {
  const authServiceMock = {
    register: vi.fn(),
  };

  beforeEach(async () => {
    authServiceMock.register.mockReset();

    await TestBed.configureTestingModule({
      imports: [SignupComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
      ],
    }).compileComponents();
  });

  it('should require all fields and Terms acceptance before submitting', async () => {
    const fixture = TestBed.createComponent(SignupComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    await component['onSubmit'](new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(authServiceMock.register).not.toHaveBeenCalled();
    expect(component['signupForm'].firstName().invalid()).toBe(true);
    expect(component['signupForm'].lastName().invalid()).toBe(true);
    expect(component['signupForm'].username().invalid()).toBe(true);
    expect(component['signupForm'].email().invalid()).toBe(true);
    expect(component['signupForm'].password().invalid()).toBe(true);
    expect(component['signupForm'].confirmPassword().invalid()).toBe(true);
    expect(component['signupForm'].acceptTerms().invalid()).toBe(true);
  });

  it('should flag passwordMismatch when confirmPassword does not match password', () => {
    const fixture = TestBed.createComponent(SignupComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component['signupModel'].set({
      firstName: 'Mohamed',
      lastName: 'Soltan',
      username: 'msoltan',
      email: 'mohamed@etutor.com',
      password: 'Password123!',
      confirmPassword: 'DifferentPassword!',
      acceptTerms: true,
    });
    fixture.detectChanges();

    const errors = component['signupForm'].confirmPassword().errors();
    expect(errors.some((e) => e.kind === 'passwordMismatch')).toBe(true);
    expect(errors.some((e) => e.message === 'Passwords do not match.')).toBe(true);
  });

  it('should call AuthService.register and navigate on valid submit', async () => {
    authServiceMock.register.mockReturnValue(
      of({
        token: 'jwt-new',
        user: {
          id: '2',
          firstName: 'Mohamed',
          lastName: 'Soltan',
          username: 'msoltan',
          email: 'mohamed@etutor.com',
        },
      })
    );

    const fixture = TestBed.createComponent(SignupComponent);
    const component = fixture.componentInstance;
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component['signupModel'].set({
      firstName: 'Mohamed',
      lastName: 'Soltan',
      username: 'msoltan',
      email: 'mohamed@etutor.com',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      acceptTerms: true,
    });
    fixture.detectChanges();

    await component['onSubmit'](new Event('submit'));
    await fixture.whenStable();

    expect(authServiceMock.register).toHaveBeenCalledWith({
      firstName: 'Mohamed',
      lastName: 'Soltan',
      username: 'msoltan',
      email: 'mohamed@etutor.com',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      acceptTerms: true,
    });
    expect(navigateSpy).toHaveBeenCalledWith(['/']);
  });
});
