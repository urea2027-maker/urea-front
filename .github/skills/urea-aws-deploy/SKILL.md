---
name: urea-aws-deploy
description: Deploy a Urea web front-end to AWS S3 (optionally behind CloudFront) with GitHub Actions and OIDC, and troubleshoot the pipeline. Use when setting up a new front-end deploy, changing the bucket/role, or debugging a failed deploy.
---

# AWS S3 deploy with GitHub Actions

Files to copy to a new front-end:

- `.github/workflows/ci.yml`: lint, typecheck, i18n, tests, build (also reusable via `workflow_call`).
- `.github/workflows/deploy.yml`: needs CI, builds, assumes the AWS role through OIDC, syncs to S3, invalidates CloudFront.
- `infra/aws/github-deploy-role.yml`: CloudFormation for the OIDC provider + least-privilege role.
- `docs/aws-deploy.md`: full human guide (Spanish).

## Setup checklist

1. Create the bucket (private + CloudFront is preferred; SPA fallback: 403/404 → `/index.html` with 200).
2. Deploy the stack, changing `GitHubRepo`, `BucketName`, `CloudFrontDistributionId`:
   `aws cloudformation deploy --stack-name <app>-github-deploy --template-file infra/aws/github-deploy-role.yml --capabilities CAPABILITY_NAMED_IAM --parameter-overrides ...`
   Use `CreateOidcProvider=false` if the account already has the GitHub provider (one per account).
3. In the repo: Settings → Secrets and variables → Actions → **Variables**: `AWS_ROLE_ARN`, `AWS_REGION`, `S3_BUCKET`, optional `CLOUDFRONT_DISTRIBUTION_ID`, `VITE_AUTH_MODE`, `VITE_API_URL`, `VITE_TELEMETRY_MODE`. Contact phones belong in the authenticated backend data store, never in `VITE_*` build variables.
4. Push to `main` or run the workflow manually.

## Rules

- **No AWS access keys** in secrets. Authentication is OIDC; the role trusts one repo and one branch.
- The role may only: list/read/write/delete in the one bucket and create invalidations on one distribution.
- Workflow permissions must include `id-token: write` and `contents: read`.
- Cache policy: hashed assets `public,max-age=31536000,immutable`; `index.html`, `sw.js`, `manifest.webmanifest` → `no-cache`.
- Never deploy without CI passing (`deploy` needs `checks`).

## Troubleshooting

| Symptom                                                   | Likely cause                                                               |
| --------------------------------------------------------- | -------------------------------------------------------------------------- |
| `Not authorized to perform sts:AssumeRoleWithWebIdentity` | Branch/repo differs from the role's trust `sub`; missing `id-token: write` |
| `AccessDenied` on S3                                      | `S3_BUCKET` differs from the stack's `BucketName`                          |
| Deep links (`/login`) return 403/404                      | CloudFront custom error response missing                                   |
| Old version still served                                  | Invalidation skipped (no distribution id) or old service worker cached     |
