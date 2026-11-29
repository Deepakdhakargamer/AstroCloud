
# AstroCloude

A modern web-based hosting platform designed to make hosting services easy to explore, manage, and purchase.

## About

AstroCloude is a hosting platform project focused on providing a simple and user-friendly experience for customers and administrators.

The website includes hosting plans, account management, and an administration interface for managing hosting services.

## Features

- Modern and responsive user interface
- User registration and login
- Hosting plans and categories
- User dashboard and order history
- Order status tracking
- Admin dashboard for managing plans and orders
- Coupon and discount management
- Persistent data storage
- Mobile-friendly design

## Tech Stack

- React & TypeScript
- Vite & Tailwind CSS v4
- Express.js API Server
- SQLite (`node:sqlite`)

## Getting Started

Follow these steps to run the project locally or on an Ubuntu/Debian (`x86_64`) VPS.

### Quick VPS Setup (Copy & Paste)

On a fresh Ubuntu/Debian VPS (run as `root` or with `sudo`):

```bash
apt-get update && apt-get install -y curl ca-certificates gnupg git
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs
hash -r
node -v

git clone https://github.com/Deepakdhakargamer/AstroCloud.git
cd AstroCloud
NODE_ENV=development npm install --include=dev --include=optional
cp .env.example .env
npm run build
npm start
```

### Prerequisites

Make sure you have the following installed:

- **Node.js `22.5` or newer** (Node `22` LTS recommended; required for built-in `node:sqlite`)
- **npm**
- **Git**

Check your Node.js version first:

```bash
node -v
```

If your Ubuntu/Debian VPS has an older Node version (e.g., `v18.x`), upgrade to Node 22 LTS:

```bash
apt-get update && apt-get install -y curl ca-certificates gnupg
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
hash -r
node -v
```

If `node -v` still shows `v18.x` after upgrading, remove Ubuntu's older `nodejs` package and reinstall:

```bash
sudo apt-get remove -y libnode-dev nodejs
sudo apt-get install -y nodejs
hash -r
node -v
```

### Step-by-Step Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/Deepakdhakargamer/AstroCloud.git
   ```

2. Navigate to the project directory:

   ```bash
   cd AstroCloud
   ```

3. Install all dependencies cleanly (ensuring `devDependencies` like `vite` / `tsx` and Linux optional native packages are included even if `NODE_ENV=production` is set):

   ```bash
   rm -rf node_modules package-lock.json
   NODE_ENV=development npm install --include=dev --include=optional
   ```

4. Configure environment variables:

   ```bash
   cp .env.example .env
   ```

   Edit `.env` to set your preferred `ADMIN_USERNAME`, `ADMIN_EMAIL`, and a strong `ADMIN_PASSWORD`.

5. Start the full-stack server:

   - **Development mode** (Express API + Vite on port `3000`):

     ```bash
     npm run dev
     ```

   - **Production mode** (recommended for live VPS hosting):

     ```bash
     npm run build
     npm start
     ```

### Custom Domain & Reverse Proxy (Nginx / Cloudflare)

When serving behind a custom domain (for example via Cloudflare + Nginx):

1. Point your domain's DNS **`A` record** (and `www` `A` or `CNAME` record if used) to your VPS public IPv4 address.
2. Add an Nginx site configuration proxying to `http://127.0.0.1:3000`:

   ```nginx
   server {
       listen 80;
       server_name yourdomain.com www.yourdomain.com;

       location / {
           proxy_pass http://127.0.0.1:3000;
           proxy_http_version 1.1;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```

3. `vite.config.js` already sets `allowedHosts: true` for development mode, and running `npm run build && npm start` runs Express directly in production without Vite dev restrictions.

### Troubleshooting

- **`ERR_UNKNOWN_BUILTIN_MODULE: No such built-in module: node:sqlite`**:
  Your server is running Node `< 22.5`. Upgrade to Node 22 LTS using the commands under **Prerequisites** above.
- **`sh: 1: vite: not found` or `tsx: not found`**:
  `NODE_ENV=production` skipped `devDependencies`. Reinstall with `NODE_ENV=development npm install --include=dev --include=optional`.
- **`Error: Cannot find native binding` (`@tailwindcss/oxide`)**:
  Clean and reinstall optional Linux bindings:

  ```bash
  rm -rf node_modules package-lock.json
  npm cache clean --force
  NODE_ENV=development npm install --include=dev --include=optional
  ```

  If your VPS npm config skips optional dependencies globally, run:

  ```bash
  npm install --no-save @tailwindcss/oxide-linux-x64-gnu lightningcss-linux-x64-gnu
  ```

- **`Blocked request. This host (...) is not allowed.`**:
  Pull the latest `vite.config.js` (`allowedHosts: true` under `server`) or run production mode (`npm run build && npm start`).

## Configuration

Copy `.env.example` to `.env` in the project root and update values as needed for your deployment.

Never commit `.env` files, passwords, API keys, or local `data/` SQLite database files to GitHub.

## Project Structure

```text
AstroCloud/
├── db/
├── public/
├── src/
│   ├── components/
│   ├── context/
│   ├── pages/
│   └── App.tsx
├── .env.example
├── index.html
├── package.json
├── server.ts
├── vite.config.js
├── README.md
└── LICENSE
```

## Contributing

Contributions, suggestions, and bug reports are welcome.

1. Fork the repository.
2. Create a new branch.
3. Make your changes.
4. Submit a pull request with a description of your changes.

## Support

If you encounter an issue, open an issue in the GitHub repository with a description of the problem and steps to reproduce it.

## License

This project is licensed under the MIT License.

See the [LICENSE](LICENSE) file for details.
