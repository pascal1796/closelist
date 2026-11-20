# CloseList

CL-01 is a browser-local monthly-close checklist with synthetic data.

## Run locally

Use Node.js 24 LTS and npm. From the repository root, run:

```sh
npm ci
npm test
npm run lint
npm run build
npm run dev
```

Open the local URL printed by Vite. The page should show Maple Finch Studio for
October 2026 with three requested items: Bank statement, Credit card statement,
and Payroll summary. All three should be marked Outstanding, and the summary
should read **3 outstanding**.

`npm test` runs the render test once. `npm run build` type-checks and writes the
production site to `dist/`. Run `npm run preview` to serve that build locally.
