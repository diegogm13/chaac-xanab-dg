import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../Services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router      = inject(Router);
  const token       = authService.getToken();

  if (token) {
    req = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    });
  }

  return next(req).pipe(
    catchError((err) => {
      // Sesión expirada o token inválido: cierra sesión y redirige a login.
      if (err?.status === 401 && authService.getToken()) {
        authService.removeToken();
        router.navigate(['/login'], { queryParams: { sessionExpired: 1 } });
      }
      return throwError(() => err);
    }),
  );
};
