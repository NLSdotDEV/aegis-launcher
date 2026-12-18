# @nlsdotdev-aegis/launcher

CLI launcher for scaffolding new Aegis TypeScript API projects.

## Installation & Usage

Install globally via npm:

```bash
npm install -g @nlsdotdev-aegis/launcher
aegis new my-app
```

Or run directly without installing globally using `npx`:

```bash
npx @nlsdotdev-aegis/launcher new my-app
```

Skip automatic dependency installation with `--no-install`:

```bash
aegis new my-app --no-install
```

## Generated Project Structure

```
my-app/
├── app/
│   ├── src/
│   │   └── index.ts      # Fastify entry point
│   ├── routes/
│   │   └── api.ts        # API routes
│   └── vendor/           # Custom/vendor modules
├── .env.example
├── .gitignore
├── package.json
└── tsconfig.json
```

## Included Template Dependencies

- **Aegis Core** (`@nlsdotdev-aegis/core`)
- **Fastify 5** (`fastify`, `@fastify/cors`, `@fastify/jwt`, `@fastify/rate-limit`, `@fastify/type-provider-typebox`, `typebox`)
- **Data & Messaging** (`ioredis`, `amqplib`)
- **Auth & Utilities** (`argon2`, `dotenv`, `node-cron`)
- **TypeScript** (`typescript`, `tsx`, `@types/node`, `@types/amqplib`)

## Development

```bash
npm run build   # Compile TypeScript to dist/
npm run lint    # Check code quality with ESLint
npm run format  # Format files with Prettier
```

## License

MIT
