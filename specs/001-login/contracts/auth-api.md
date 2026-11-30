# Contract: Auth API (proposal for urea-back)

Used by `src/features/auth/services/httpAuthService.ts` when `VITE_AUTH_MODE=http`.
Base URL comes from `VITE_API_URL`.

## POST `/auth/login`

Request (`application/json`):

```json
{ "email": "user@company.com", "password": "secret" }
```

Responses:

| Status          | Meaning                           | Front-end behavior                      |
| --------------- | --------------------------------- | --------------------------------------- |
| 200             | Authenticated                     | Body below; session is stored           |
| 400, 401        | Wrong credentials / invalid input | Shows `auth:errors.invalid_credentials` |
| other 4xx/5xx   | Server problem                    | Shows `auth:errors.unknown`             |
| network failure | Backend unreachable               | Shows `auth:errors.network`             |

200 body:

```json
{
  "token": "<access token>",
  "user": { "id": "42", "name": "Ana Pérez", "email": "user@company.com" }
}
```

## Notes

- CORS must allow the front-end origin (the S3/CloudFront domain and `capacitor://localhost`,
  `https://localhost` for the native shells).
- Open question for the backend team: refresh tokens and `httpOnly` cookie support.
