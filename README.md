# FindBack React frontend

This Vite + React single-page application recreates the FindBack Lost & Found frontend. The existing Next.js app remains the only backend: its `/api` routes continue to handle accounts, cookies, reports, image uploads, matching, claims, and admin actions.

## Run locally

1. Start the existing Next.js app in `../lost-found` with `npm run dev` (port 3000).
2. In this folder, install dependencies with `npm install`.
3. Run `npm run dev`. Vite forwards `/api` requests to `http://localhost:3000`, so local development does not need CORS.

To use another local API server, set `API_PROXY_TARGET` in `.env.local`.

## Deploy the React frontend

Deploy this folder as a static Vite site. The build command is `npm run build` and the publish directory is `dist`. Set the build-time variable `VITE_API_URL` to the origin of the deployed Next.js app, for example `https://findback-api.example.com` (no trailing slash). Vercel and Netlify SPA fallback files are included so direct links such as `/reports/123` load the React app.

## Allow the deployed frontend to use the Next.js API

On the **Next.js backend deployment**, set `CORS_ORIGINS` to the exact React frontend origin, including `https://` and any non-default port. For example:

```text
CORS_ORIGINS=https://findback.example.com
```

Use a comma-separated list only when multiple known frontend origins need access. Do not use `*`: authenticated requests use the HttpOnly session cookie, so the backend must return a specific allowed origin and `Access-Control-Allow-Credentials`. Redeploy the backend after setting the variable. The API also supports credentialed preflight requests, and uses `SameSite=None; Secure` session cookies when `CORS_ORIGINS` is configured.

Both deployed sites must use HTTPS. For reliable cookie login across browsers, use frontend and API hostnames under the same site (for example `app.example.com` and `api.example.com`); some browsers block cookies entirely when the API is on a third-party site, which CORS settings cannot override.

## React concepts used

- Functional components and props for pages, navigation, report cards, and reusable UI.
- `useState` and controlled forms for input, loading, and error state; `useEffect` for API loading.
- `useContext` for the shared signed-in user and role.
- React Router for client-side pages and protected admin/member routes.
- Zod for client-side validation; the Next.js API still validates every request independently.
- Fetch API with `credentials: "include"` so the browser sends the backend's HttpOnly session cookie.

Run `npm test`, `npm run lint`, and `npm run build` to validate the frontend.
