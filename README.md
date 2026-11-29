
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

### Prerequisites

Make sure you have the following installed:

- **Node.js `22.5` or newer** (Node `22` LTS recommended; required for built-in `node:sqlite`)
- **npm**
- **Git**

Check your Node.js version first:

```bash
node -v
```

If your Ubuntu/Debian VPS has an older Node version installed, upgrade to Node 22 LTS:

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
```

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/Deepakdhakargamer/AstroCloude.git
   ```

2. Navigate to the project directory:

   ```bash
   cd AstroCloude
   ```

3. Install dependencies cleanly (including Linux optional native packages):

   ```bash
   rm -rf node_modules package-lock.json
   npm install --include=optional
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

   - **Production mode** (build frontend & server bundle, then start):

     ```bash
     npm run build
     npm start
     ```

### Troubleshooting: `Cannot find native binding` (`@tailwindcss/oxide`)

If `npm run dev` or `npm run build` fails with `Error: Cannot find native binding` from `@tailwindcss/oxide` (due to npm's optional-dependencies bug or a lockfile generated on another OS), run:

```bash
rm -rf node_modules package-lock.json
npm cache clean --force
npm install --include=optional
```

If your VPS npm config skips optional dependencies globally, explicitly install the Linux x64 native bindings as well:

```bash
npm install --no-save @tailwindcss/oxide-linux-x64-gnu lightningcss-linux-x64-gnu
```

## Configuration

Copy `.env.example` to `.env` in the project root and update values as needed for your deployment.

Never commit `.env` files, passwords, API keys, or local `data/` SQLite database files to GitHub.

## Project Structure

```text
AstroCloude/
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
├── vite.config.ts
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
