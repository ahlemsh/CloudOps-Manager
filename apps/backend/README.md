# Backend — NestJS API

The NestJS REST API exposes versioned endpoints under `/api/v1`, enforces JWT-based
authentication and role-based access control, and connects to PostgreSQL through Prisma.
Swagger/OpenAPI documentation is served at `/api/docs`.

## Password reset email

The password reset endpoints are `POST /api/v1/auth/forgot-password` and
`POST /api/v1/auth/reset-password`. Configure the following variables in the backend environment to send reset links
through SMTP. For local development, the API also reads `apps/frontend/.env` so an
existing local SMTP setup can be reused; production should provide these variables to
the backend process/container.

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USE_TLS=true
SMTP_USERNAME=your-account@gmail.com
SMTP_PASSWORD=your-google-app-password
SMTP_FROM_EMAIL=your-account@gmail.com
SMTP_FROM_NAME=CloudOps Manager
FRONTEND_URL=http://localhost:3000
```

For Gmail, use an app password rather than the account's normal password. Reset tokens
are single-use, expire after one hour, and are stored only as hashes.
