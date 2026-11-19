import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class LoginComponent implements OnInit {
  email = '';
  password = '';
  loading = false;
  errorMessage = '';
  infoMessage = '';

  constructor(
    private readonly authService: AuthService,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    if (this.route.snapshot.queryParamMap.get('registered') === 'true') {
      this.infoMessage = 'Registrazione completata. Ora puoi accedere.';
    } else if (this.route.snapshot.queryParamMap.get('sessionExpired') === 'true') {
      this.infoMessage = 'La sessione è scaduta. Accedi di nuovo per continuare.';
    }
  }

  submit(): void {
    if (this.loading || !this.email.trim() || !this.password) return;

    this.loading = true;
    this.errorMessage = '';

    this.authService.login({
      email: this.email.trim(),
      password: this.password,
    }).pipe(
      finalize(() => this.loading = false),
    ).subscribe({
      next: () => {
        const requestedUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const destination = requestedUrl?.startsWith('/') && !requestedUrl.startsWith('//')
          ? requestedUrl
          : '/new-analysis';
        void this.router.navigateByUrl(destination);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage = error.status === 401
          ? 'Email o password non corrette.'
          : error.status === 0
            ? 'Backend non raggiungibile. Controlla che Spring Boot sia avviato.'
            : 'Accesso non riuscito. Riprova tra poco.';
      },
    });
  }
}
