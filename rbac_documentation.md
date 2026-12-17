# Expense Tracker: Role-Based Access Control (RBAC) Architecture

This document explains the Role-Based Access Control (RBAC) implementation across the Angular frontend and Spring Boot backend for the Expense Tracker application.

## Overview
The RBAC system ensures that users only have access to the resources and actions they are explicitly granted. It uses a **Resource-Action** model where permissions are defined by a combination of a `Resource` (e.g., `EXPENSE`) and an `Action` (e.g., `CREATE`).

---

## Backend Implementation (Spring Boot & Java)

### 1. Database Schema & Entities
Instead of overly complex nested templates, the backend uses a simplified mapping:
- **`Action`**: Represents an operation (e.g., `CREATE`, `READ`, `UPDATE`, `DELETE`).
- **`Resource`**: Represents a domain entity (e.g., `EXPENSE`, `CATEGORY`, `USER`).
- **`ResourceAction`**: A mapping table combining a Resource and an Action (e.g., `EXPENSE:CREATE`).
- **`Role`**: Represents a user role (e.g., `ROLE_ADMIN`, `ROLE_USER`). A Role has a `@ManyToMany` relationship with `ResourceAction`.

### 2. Seeding Data (`DataInitializer.java`)
On startup, the backend automatically seeds the database:
1. Creates fundamental Actions and Resources.
2. Creates the `ResourceAction` combinations.
3. Creates the `ROLE_ADMIN` and `ROLE_USER` roles.
4. Grants all available `ResourceAction`s to `ROLE_ADMIN`.
5. Creates a default admin user (`admin@expensetracker.com` / `admin123`) and assigns it `ROLE_ADMIN`.

### 3. Authentication & Security
- **JWT Tokens**: When a user logs in, a JWT token is generated.
- **Permissions Extraction**: In `AuthenticationServiceImpl`, when returning the `AuthResponse` or `UserProfileResponse`, the backend iterates through the user's roles, extracts all linked `ResourceAction`s, and formats them as strings (e.g., `["EXPENSE:CREATE", "USER:DELETE"]`).
- **Transactional Context**: The `login` method is marked with `@Transactional(readOnly = true)` to ensure that lazy-loaded roles and permissions can be successfully fetched from the database without throwing a `LazyInitializationException`.
- **Public Endpoints**: Authentication endpoints (`/auth/login`, `/auth/register`) bypass the JWT filter entirely using `shouldNotFilter` to prevent expired tokens from blocking new login attempts.

---

## Frontend Implementation (Angular & TypeScript)

### 1. Storing Permissions (`AuthService.ts`)
- Upon a successful login, the frontend receives the JWT token and the array of permissions.
- Both the token and the `user_permissions` array are stored in the browser's `localStorage`.
- `AuthService` exposes helper methods: `isAdmin()` (checks if the user has `ROLE_ADMIN`) and `hasPermission(permission: string)` (checks if the specific permission exists in the array).

### 2. UI Rendering (`*appHasPermission` Directive)
To dynamically hide or show UI elements (like buttons) based on permissions, a custom structural directive (`HasPermissionDirective`) was created.
- **Selector**: `*appHasPermission`
- **Logic**: It injects the `AuthService` and checks `isAdmin()` or `hasPermission()`. If true, it renders the HTML element. If false, it removes it from the DOM completely.
- **Usage Example**:
  ```html
  <button *appHasPermission="'EXPENSE:CREATE'">
    Create Expense
  </button>
  ```

### 3. Route Guards
Angular Route Guards (`admin.guard.ts`) protect entire pages from unauthorized access by checking the roles stored in the JWT payload or permissions via the `AuthService` before allowing navigation.

### 4. Sidebar Dynamic Menus
The sidebar navigation conditionally renders entire sections (like "User Management" or "System Settings") using `*ngIf="isAdmin"`, ensuring that standard users cannot even see the links to administrative panels.
