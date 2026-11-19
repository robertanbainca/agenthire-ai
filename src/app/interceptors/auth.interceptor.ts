import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const isAgentHireApi = request.url.startsWith('http://localhost:8080/api/');
  const isPublicAuthRequest = request.url.endsWith('/auth/login') ||
    request.url.endsWith('/auth/register');
  const token = authService.getToken();

  const authenticatedRequest = isAgentHireApi && token && !isPublicAuthRequest
    ? request.clone({
        setHeaders: { Authorization: `Bearer ${token}` },
      })
    : request;

  return next(authenticatedRequest).pipe(
    catchError((error: HttpErrorResponse) => {
      if (isAgentHireApi && !isPublicAuthRequest && error.status === 401) {
        authService.clearSession();
        void router.navigate(['/login'], {
          queryParams: { sessionExpired: true },
        });
      }

      return throwError(() => error);
    }),
  );
};
