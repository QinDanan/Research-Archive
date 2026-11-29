# Research Archive

A personal archive of research, discoveries, and scholarly achievements across disciplines.

## Local development

Requires Node.js and npm.

```sh
npm install
npm run dev
```

Open http://localhost:3000.

Copy `.env.example` to `.env` and configure the administrator credentials and Firebase settings if using Google sign-in. Keep local configuration and archive data private.

## Features

- Searchable research gallery and individual research pages
- English and Chinese interfaces, light and dark themes
- Citation export, metadata, and machine-readable indexes
- Curator tools for managing research records

The initial gallery contains demonstration records. Replace them with actual research records before public deployment. The server requires a persistent data directory for production; authentication and public data handling should be reviewed before deployment.
