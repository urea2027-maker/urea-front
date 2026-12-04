# Contract: Auth API

Used by `src/features/auth/services/httpAuthService.ts` when `VITE_AUTH_MODE=http`.
Base URL comes from `VITE_API_URL`.

## POST `/auth/login`

Request (`application/json`):

```json
{ "email": "user@company.com", "password": "secret" }
```

Responses:

| Status          | Meaning                            | Front-end behavior                                      |
| --------------- | ---------------------------------- | ------------------------------------------------------- |
| 200             | Authenticated                      | Validate the session, then store it                     |
| 202             | `new_password_required` challenge  | Keep challenge in memory and show the password form     |
| 400, 401        | Invalid input / credentials        | Shows `auth:errors.invalid_credentials`                 |
| 429             | Too many attempts                  | Shows `auth:errors.rate_limited`                        |
| other 4xx/5xx   | Server problem                     | Shows `auth:errors.unknown`                             |
| network failure | Backend unreachable                | Shows `auth:errors.network`                             |

200 body:

```json
{
  "token": "<Cognito ID token>",
  "user": {
    "id": "42", "name": "Ana Pérez", "email": "user@company.com",
    "role": "driver", "companyId": "white-martins"
  }
}
```

202 body:

```json
{
  "challenge": "new_password_required",
  "username": "canonical-cognito-username",
  "session": "<short-lived Cognito challenge session>"
}
```

## POST `/auth/new-password`

Request (`application/json`):

```json
{
  "username": "canonical-cognito-username",
  "session": "<short-lived Cognito challenge session>",
  "newPassword": "<password chosen by the user>"
}
```

`200` returns the same authenticated `Session` shape above. `401` means the challenge is invalid or
expired, `422` means the password does not meet the Cognito policy, and `429` means attempts are
being throttled. The front-end must never persist or log the challenge session or password.

## Notes

- CORS must allow the front-end origin (the S3/CloudFront domain and `capacitor://localhost`,
  `https://localhost` for the native shells).
- MFA and refresh-token renewal are not yet supported.
