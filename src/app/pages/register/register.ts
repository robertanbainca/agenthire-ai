import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
export class RegisterComponent {
  name = '';
  email = '';
  password = '';
  confirmPassword = '';
  loading = false;
  errorMessage = '';

  constructor(
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  get passwordsMatch(): boolean {
    return this.password === this.confirmPassword;
  }

  submit(): void {
    if (this.loading || !this.passwordsMatch || this.password.length < 8) return;

    this.loading = true;
    this.errorMessage = '';

    this.authService.register({
      name: this.name.trim(),
      email: this.email.trim(),
      password: this.password,
    }).pipe(
      finalize(() => this.loading = false),
    ).subscribe({
      next: () => void this.router.navigate(['/login'], {
        queryParams: { registered: true },
      }),
      error: (error: HttpErrorResponse) => {
        if (error.status === 409) {
          this.errorMessage = 'Esiste già un account con questa email.';
        } else if (error.status === 400) {
          this.errorMessage = 'Controlla nome, email e password. La password deve avere almeno 8 caratteri.';
        } else if (error.status === 0) {
          this.errorMessage = 'Backend non raggiungibile. Controlla che Spring Boot sia avviato.';
        } else {
          this.errorMessage = 'Registrazione non riuscita. Riprova tra poco.';
        }
      },
    });
  }
}
