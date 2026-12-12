# Aarogya Shakti API

Next.js route handlers for the queue app in the repository root. See the root README for the full picture, the demo credentials and the list of what is not built.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # 25 tests against the in-memory store
npm run build
```

Layout:

- `src/app/api/**` route handlers, one file per endpoint
- `src/lib/auth.ts` JWT sign and verify with `jose`, no fallback secret
- `src/lib/otp.ts` code issue and verify: HMAC hashed, expiring, attempt limited
- `src/lib/http.ts` cookies, session lookup, role guard
- `src/lib/store/` the store contract, an in-memory adapter and a Postgres adapter
- `schema.sql` tables, functions and RLS
- `test/` API tests
