import { Routes } from '@angular/router';
import { HomeComponent }         from './pages/home/home';
import { NewAnalysisComponent }  from './pages/new-analysis/new-analysis';
import { DashboardComponent }    from './pages/dashboard/dashboard';
import { HistoryComponent }      from './pages/history/history';
import { CareerCoachComponent }  from './pages/career-coach/career-coach';
import { LoginComponent }        from './pages/login/login';
import { RegisterComponent }     from './pages/register/register';
import { authGuard }             from './guards/auth.guard';

export const routes: Routes = [
  { path: '',              redirectTo: 'home', pathMatch: 'full' },
  { path: 'home',          component: HomeComponent },
  { path: 'login',         component: LoginComponent },
  { path: 'register',      component: RegisterComponent },
  { path: 'new-analysis',  component: NewAnalysisComponent, canActivate: [authGuard] },
  { path: 'dashboard',     component: DashboardComponent, canActivate: [authGuard] },
  { path: 'career-coach',  component: CareerCoachComponent, canActivate: [authGuard] },
  { path: 'history',       component: HistoryComponent, canActivate: [authGuard] },
  { path: '**',            redirectTo: 'home' },
];
