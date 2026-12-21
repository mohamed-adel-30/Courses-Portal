import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, defer, delay, map, of, tap, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  ApiAuthResponseDto,
  AuthResponse,
  AuthUser,
  LoginRequest,
  RegisterRequest,
} from '../models/auth.model';

interface StoredMockUser extends AuthUser {
  password: string;
}

interface ApiErrorBody {
  message?: string;
  detail?: string;
  title?: string;
  errors?: Record<string, string[]>;
}

const TOKEN_STORAGE_KEY = 'etutor_token';
const USER_STORAGE_KEY = 'etutor_user';
const MOCK_USERS_STORAGE_KEY = 'etutor_mock_users';

const DEFAULT_DEMO_USER: StoredMockUser = {
  id: 'demo-user-1',
  firstName: 'Mohamed',
  lastName: 'Soltan',
  username: 'msoltan',
  email: 'student@etutor.com',
  password: 'Password123!',
};

export function extractApiErrorMessage(err: unknown, fallback: string): string {
  const errorBody = (err as { error?: ApiErrorBody | string })?.error;

  if (typeof errorBody === 'string' && errorBody.trim().length > 0) {
    return errorBody;
  }

  if (errorBody && typeof errorBody === 'object') {
    if (errorBody.errors && typeof errorBody.errors === 'object') {
      const firstFieldErrors = Object.values(errorBody.errors).find(
        (list) => Array.isArray(list) && list.length > 0
      );
      if (firstFieldErrors?.[0]) {
        return firstFieldErrors[0];
      }
    }
    if (errorBody.detail?.trim()) {
      return errorBody.detail;
    }
    if (errorBody.message?.trim()) {
      return errorBody.message;
    }
    if (errorBody.title?.trim()) {
      return errorBody.title;
    }
  }

  return fallback;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly userSignal = signal<AuthUser | null>(this.loadStoredUser());

  readonly currentUser = this.userSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.userSignal() !== null);

  getToken(): string | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  }

  login(payload: LoginRequest): Observable<AuthResponse> {
    if (environment.useMockData) {
      return defer(() => {
        const users = this.getMockUsers();
        const normalizedEmail = payload.email.trim().toLowerCase();
        const matched = users.find(
          (u) =>
            u.email.toLowerCase() === normalizedEmail &&
            u.password === payload.password
        );

        if (!matched) {
          return throwError(() => ({
            error: { message: 'Invalid email address or password.' },
          })).pipe(delay(300));
        }

        const { password: _, ...safeUser } = matched;
        const response: AuthResponse = {
          token: `mock-jwt-token-${safeUser.id}-${Date.now()}`,
          user: safeUser,
        };
        return of(response).pipe(
          delay(300),
          tap((res) => this.persistSession(res))
        );
      });
    }

    return this.http
      .post<ApiAuthResponseDto>(`${environment.apiUrl}/Auth/login`, payload)
      .pipe(
        map((dto) => this.mapAuthResponse(dto)),
        tap((res) => this.persistSession(res))
      );
  }

  register(payload: RegisterRequest): Observable<AuthResponse> {
    if (environment.useMockData) {
      return defer(() => {
        const users = this.getMockUsers();
        const normalizedEmail = payload.email.trim().toLowerCase();
        const normalizedUsername = payload.username.trim().toLowerCase();

        if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
          return throwError(() => ({
            error: { message: 'An account with this email already exists.' },
          })).pipe(delay(300));
        }

        if (users.some((u) => u.username.toLowerCase() === normalizedUsername)) {
          return throwError(() => ({
            error: { message: 'This username is already taken.' },
          })).pipe(delay(300));
        }

        const newUser: StoredMockUser = {
          id: `user-${Date.now()}`,
          firstName: payload.firstName.trim(),
          lastName: payload.lastName.trim(),
          username: payload.username.trim(),
          email: normalizedEmail,
          password: payload.password,
        };

        this.saveMockUsers([...users, newUser]);

        const { password: _, ...safeUser } = newUser;
        const response: AuthResponse = {
          token: `mock-jwt-token-${safeUser.id}-${Date.now()}`,
          user: safeUser,
        };

        return of(response).pipe(
          delay(350),
          tap((res) => this.persistSession(res))
        );
      });
    }

    return this.http
      .post<ApiAuthResponseDto>(`${environment.apiUrl}/Auth/register`, payload)
      .pipe(
        map((dto) => this.mapAuthResponse(dto)),
        tap((res) => this.persistSession(res))
      );
  }

  logout(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
    }
    this.userSignal.set(null);
    void this.router.navigate(['/']);
  }

  private mapAuthResponse(dto: ApiAuthResponseDto): AuthResponse {
    return {
      token: dto.token,
      expiresAt: dto.expiration,
      user: {
        id: dto.userId,
        firstName: dto.firstName,
        lastName: dto.lastName,
        username: dto.userName,
        email: dto.email,
      },
    };
  }

  private persistSession(response: AuthResponse): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(TOKEN_STORAGE_KEY, response.token);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(response.user));
    }
    this.userSignal.set(response.user);
  }

  private loadStoredUser(): AuthUser | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!raw || !token) {
      return null;
    }
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  }

  private getMockUsers(): StoredMockUser[] {
    if (typeof localStorage === 'undefined') {
      return [DEFAULT_DEMO_USER];
    }
    const raw = localStorage.getItem(MOCK_USERS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(
        MOCK_USERS_STORAGE_KEY,
        JSON.stringify([DEFAULT_DEMO_USER])
      );
      return [DEFAULT_DEMO_USER];
    }
    try {
      return JSON.parse(raw) as StoredMockUser[];
    } catch {
      return [DEFAULT_DEMO_USER];
    }
  }

  private saveMockUsers(users: StoredMockUser[]): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(MOCK_USERS_STORAGE_KEY, JSON.stringify(users));
    }
  }
}
