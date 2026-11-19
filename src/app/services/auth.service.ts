import { HttpClient } from '@angular/common/http';
import { computed, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  tokenType: 'Bearer';
  user: AuthUser;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = 'http://localhost:8080/api/auth';
  private readonly tokenKey = 'agenthire_auth_token';
  private readonly tokenState = signal<string | null>(this.readStoredToken());

  readonly currentUser = signal<AuthUser | null>(null);
  readonly isAuthenticated = computed(() => this.hasValidToken());

  constructor(private readonly http: HttpClient) {
    if (!this.hasValidToken()) {
      this.clearSession();
    }
  }

  register(request: RegisterRequest): Observable<AuthUser> {
    return this.http.post<AuthUser>(`${this.apiUrl}/register`, request);
  }

  login(request: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, request).pipe(
      tap(response => {
        this.storeToken(response.token);
        this.currentUser.set(response.user);
      }),
    );
  }

  getProfile(): Observable<AuthUser> {
    return this.http.get<AuthUser>(`${this.apiUrl}/me`).pipe(
      tap(user => this.currentUser.set(user)),
    );
  }

  getToken(): string | null {
    return this.tokenState();
  }

  hasValidToken(): boolean {
    const token = this.tokenState();
    return !!token && !this.isTokenExpired(token);
  }

  logout(): void {
    this.clearSession();
  }

  clearSession(): void {
    this.tokenState.set(null);
    this.currentUser.set(null);
    try {
      sessionStorage.removeItem(this.tokenKey);
    } catch {
      // Lo storage può essere disabilitato dal browser.
    }
  }

  private storeToken(token: string): void {
    this.tokenState.set(token);
    try {
      // sessionStorage limita la persistenza alla scheda corrente.
      sessionStorage.setItem(this.tokenKey, token);
    } catch {
      // Il token resta comunque disponibile in memoria fino al refresh.
    }
  }

  private readStoredToken(): string | null {
    try {
      return sessionStorage.getItem(this.tokenKey);
    } catch {
      return null;
    }
  }

  private isTokenExpired(token: string): boolean {
    try {
      const payload = token.split('.')[1];
      if (!payload) return true;

      const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
      const decoded = JSON.parse(atob(base64)) as { exp?: number };
      return !decoded.exp || decoded.exp * 1000 <= Date.now();
    } catch {
      return true;
    }
  }
}
