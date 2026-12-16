import { Routes } from '@angular/router';
import { Login } from './pages/login/login';
import { Signup } from './pages/signup/signup';
import { ForgotPassword } from './pages/forgot-password/forgot-password';
import { MainLayout } from './layout/main-layout/main-layout';
import { Categories } from './pages/categories/categories';
import { Dashboard } from './pages/dashboard/dashboard';
import { AllExpenses } from './pages/all-expenses/all-expenses';
import { MyExpenses } from './pages/my-expenses/my-expenses';
import { Users } from './pages/users/users';
import { Roles } from './pages/roles/roles';
import { Resources } from './pages/resources/resources';
import { Actions } from './pages/actions/actions';
import { Permissions } from './pages/permissions/permissions';
import { Profile } from './pages/profile/profile';
import { Settings } from './pages/settings/settings';
import { Notifications } from './pages/notifications/notifications';
import { authGuard } from './guards/auth.guard';
import { adminGuard } from './guards/admin.guard';

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: 'signup', component: Signup },
  { path: 'forgot-password', component: ForgotPassword },
  { 
    path: '', 
    component: MainLayout,
    canActivate: [authGuard],
    children: [
      { path: 'dashboard', component: Dashboard },
      { path: 'categories', component: Categories },
      { path: 'all-expenses', component: AllExpenses },
      { path: 'my-expenses', component: MyExpenses },
      { path: 'users', component: Users, canActivate: [adminGuard] },
      { path: 'roles', component: Roles, canActivate: [adminGuard] },
      { path: 'resources', component: Resources, canActivate: [adminGuard] },
      { path: 'actions', component: Actions, canActivate: [adminGuard] },
      { path: 'permissions', component: Permissions, canActivate: [adminGuard] },
      { path: 'profile', component: Profile },
      { path: 'settings', component: Settings },
      { path: 'notifications', component: Notifications },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
    ]
  },
  { path: '**', redirectTo: '/login' }
];
