# Expense Tracker — Angular 21 Frontend

Modern Angular 21 standalone-component frontend for the **Expensive Tracker** full-stack application, featuring JWT authentication, RBAC route guards & structural permission directives, live Chart.js analytics, and full CRUD workflows.

---

## Features

- **Authentication & Session Security**
  - Sign In (`/login`) with quick demo credential buttons (`Admin` & `Standard User`)
  - Self-registration (`/signup`) matching backend validation rules
  - HTTP Interceptor (`authInterceptor`) attaching Bearer JWTs and handling `401` session expiration
  - Server-backed Logout (`POST /auth/logout`) revoking token `jti`
- **RBAC UI Enforcement**
  - `authGuard` & `adminGuard` protecting authenticated and admin routes
  - `*appHasPermission="'EXPENSE:CREATE'"` structural directive dynamically controlling action buttons
- **Analytics & Expense Management**
  - **Dashboard** (`/dashboard`) — Live KPI cards, 6-month trend line chart, and category breakdown doughnut chart (`ng2-charts` / `chart.js`)
  - **My Expenses** (`/my-expenses`) — Create, edit, view, delete, search, category filter, pagination, and CSV export
  - **All Expenses** (`/all-expenses`) — Organization-wide view (Admin) or scoped view (User) with user/category filters
  - **Categories** (`/categories`) — Full CRUD with duplicate and in-use protection
  - **Profile** (`/profile`) — View roles/permissions and update name, phone, or password
- **Admin RBAC Console** (`/users`, `/roles`, `/resources`, `/actions`, `/permissions`)
  - Manage user active status & assigned roles
  - Create/edit/delete custom roles, resources, and actions
  - Interactive Role × Resource × Action permissions matrix

---

## Running Locally

### Prerequisites
- Node.js 20+ and npm
- Spring Boot backend running on `http://localhost:8080`

### Development Server
```bash
npm install
npm start
```
Open `http://localhost:4200/`.

### Build & Tests
```bash
npm run build
npx ng test --watch=false
```
