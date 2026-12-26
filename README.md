# ServeEase – Service Booking Platform

ServeEase is a service booking platform designed to connect customers with service providers. It allows customers to discover services, book appointments, manage their bookings, and raise complaints when necessary. Service providers can manage their services, schedules, and bookings, while administrators can oversee platform activities.

## Project Objective

The objective of ServeEase is to simplify the process of finding and booking local services through a centralized platform.

It aims to provide:
- A convenient service discovery and booking experience.
- Dedicated dashboards for customers, service providers, and administrators.
- Booking and schedule management.
- A complaint management system for better accountability.

## Technology Stack

### Frontend
- React
- JavaScript
- Tailwind CSS
- Vite
- React Router
- Browser Local Storage (mock data persistence)

### Backend (Planned)
- Java 21
- Spring Boot
- Spring Security
- JWT Authentication
- Spring Data JPA / Hibernate
- PostgreSQL

## User Roles

### 1. Customer
- Register and log in.
- Browse and filter available services.
- View service details.
- Book services.
- Track and manage bookings.
- Cancel eligible bookings.
- Submit and track complaints.

### 2. Service Provider
- Manage service listings.
- Set service duration and pricing.
- Manage availability and working schedules.
- View and manage customer bookings.
- Update booking statuses.
- Manage profile information.

### 3. Administrator
- View platform statistics.
- Manage service provider approvals.
- View registered users.
- Monitor platform services and bookings.
- Investigate and manage customer complaints.

## Key Features

- Role-based dashboards and navigation.
- Service discovery with category-based filtering.
- Booking management with status tracking.
- Provider availability and schedule management.
- Booking validation and overlap prevention.
- Provider approval workflow.
- Booking-linked complaint management.
- Complaint status tracking and administrative responses.
- Responsive user interface for different screen sizes.

## Project Structure
```text
ServeEase/
├── backend/              # Backend application
├── frontend/             # React frontend application
│   ├── public/           # Static assets and images
│   ├── src/              # Application source code
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── docs/                 # Project documentation
└── README.md             # Project overview and instructions
```
## Getting Started

### Prerequisites

- Node.js and npm
- Git

### Run the Frontend

1. Clone the repository:
 ```bash
   git clone https://github.com/archit05-dev/ServeEase
 ```
2. Navigate to the frontend directory:
 ```bash
   cd ServeEase/frontend
 ```
3. Install dependencies:
 ```bash
   npm install
 ```

4. Start the development server:
 ```bash
   npm run dev
 ```
5. Open the local URL displayed in the terminal (usually http://localhost:5173).

### Build for Production
 ```bash
   npm run build
 ```
### Run Linting
 ```bash
   npm run lint
 ```

## Demo Access & Administrator Setup

ServeEase supports three user roles: Customer, Service Provider, and Administrator.

For demonstration purposes, the following access methods are available:

| Role | Access |
|---|---|
| Customer | Register through the application |
| Service Provider | Register through the application |
| Administrator | Use the demo setup instructions below |

### Administrator Dashboard Access

Administrator registration is restricted and cannot be performed through the public registration page.

To access the Admin Dashboard during a local demonstration:

1. Start the frontend application.
2. Open the application in your browser.
3. Open Developer Tools (`F12`).
4. Navigate to the Console tab.
5. Execute the following setup script:

```javascript
const users = JSON.parse(localStorage.getItem("serveease_users") || "[]");

const admin = {
  id: "demo-admin-001",
  name: "ServeEase Admin",
  email: "admin@serveease.test",
  phone: "9999999999",
  accountType: "ADMIN",
  password: "AdminTest123",
  createdAt: new Date().toISOString()
};

const existingIndex = users.findIndex(
  user => user.email === admin.email
);

if (existingIndex >= 0) {
  users[existingIndex] = admin;
} else {
  users.push(admin);
}

localStorage.setItem("serveease_users", JSON.stringify(users));

const { password, ...sessionUser } = admin;

localStorage.setItem(
  "serveease_current_user",
  JSON.stringify(sessionUser)
);

console.log("Demo administrator account created successfully!");
```

6. Navigate to `/admin/dashboard`.

### Demonstrating the Application

For a complete demonstration, you can:

- Register a Customer account.
- Register a Service Provider account.
- Create services as a provider.
- Book services as a customer.
- Manage bookings through the respective dashboards.
- Access the Admin Dashboard to inspect users, providers, services, and bookings.
- Submit a complaint as a customer and manage it as an administrator.

**Note:** This setup creates a demonstration administrator account using browser Local Storage. It is intended only for local frontend testing and demonstration. It is not a production authentication or administrator provisioning mechanism.
## Current Implementation Status

- Frontend development: Completed.
- Customer, provider, and administrator dashboards: Implemented.
- Booking and complaint workflows: Implemented using mock services.
- Frontend data persistence: Browser Local Storage.
- Backend :Pending.

Note: The current frontend uses mock services and browser Local Storage for application data. Backend API integration and server-side persistence are separate implementation steps.

## Future Scope

- Integrate the Spring Boot backend.
- Implement secure server-side authentication and authorization.
- Connect PostgreSQL for persistent application data.
- Replace mock services with backend API calls.
- Deploy the complete application.

## Author

Archit Singhal

GitHub: https://github.com/archit05-dev

---

ServeEase – Making local service booking simpler.