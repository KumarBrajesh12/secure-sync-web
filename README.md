# SecureSync — Web Prototype

> Your files. Your devices. Your control.

SecureSync is a private, local-first file manager that syncs your phone, laptop and tablet **directly with each other** — over the same Wi-Fi, or through an end-to-end encrypted tunnel when you're away. There is no cloud storage: files live only in SecureSync's private storage on devices you own.

This repository is the **static, interactive web prototype** used to explore and present the product on desktop, tablet and mobile. Every operation is simulated in the browser with demo data.

## Principles the UI is built around

- **No server, no cloud.** The prototype is a static export. Demo state is kept in this browser's `localStorage` and never sent anywhere. File imports record only names and sizes — contents are never read.
- **Show only the differences.** Devices compare file lists (metadata). Each device sees only what *it* is missing — as previews, newest first — and the user chooses what to import. A device that already has everything shows nothing.
- **Keys stay home.** Encryption keys are created and kept on the device that encrypted a file. They never travel with the file, and they're retained even after the file is deleted.
- **Two-way trust.** Pairing, tunnels and shares require approval on both sides and matching security words.
- **Hidden from the system.** Files sit in app-controlled storage behind a fingerprint / PIN app lock.

## What you can try

| Area | Interactions |
|---|---|
| Login & onboarding | Biometric or password sign-in, local-first recovery options, setup wizard |
| My Files | Import (picker / drag-and-drop), folders, rename, move, copy, export, encrypt/decrypt, favorites, filters, multi-select, details drawer, recycle bin |
| Devices | QR / code pairing with two-way verification, nearby discovery, rename, revoke, simulate offline |
| Synchronization | Per-device differences, selective import with live progress, conflict resolution, "how each device sees it" |
| Secure Vault | Vault unlock with auto-lock, in-memory preview, encrypted export |
| Key Manager | Key details, rotation, recovery kit, retained keys, permanent destruction |
| Secure Tunnel | Live handshake, direct vs relay fallback, failure & reconnect, invitations, diagnostics |
| Transfers | Queue engine (3 at a time), pause / resume / cancel / retry, details |
| Shared Files | Invitations with permissions, expiry, one-time access and explicit decryption grants; accept incoming shares |
| Activity | Searchable local audit log, day grouping, event details, CSV export |
| Settings | Profile, password, PIN, auto-lock, encryption defaults, storage & recycle bin — all saved on device |
| Business | Members, teams, device approvals, published policies, self-hosted deployment & relays |

Use the **flask icon** in the header to switch demo scenarios (everything synced, encrypted imports, source offline, away from home, new device) or reset the demo, and the **device switcher** in the sidebar to view the app as a different device.

## Stack

Next.js (App Router, `output: "export"`) · React · TypeScript · Tailwind CSS v4 · Radix primitives · Lucide · Zustand · Recharts · Sonner · date-fns

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static site in ./out — host it on any static web server
```

Any credentials work on the login screen.

## Structure

```
src/
  app/                 routes (login, onboarding, /app/* screens, design-system, 404)
  components/
    ui/                buttons, cards, badges, dialogs, menus, controls
    common/            page header, stat card, empty state, file & device icons, dialogs
    layout/            app shell, sidebar, header, search, lock screen, global dialogs
    files/ sync/ devices/ keys/ tunnel/ sharing/ overview/
  config/navigation.ts sidebar + mobile navigation
  data/                demo seed data and scenarios
  lib/                 manifest comparison (sync.ts), formatters
  store/               persisted demo store, transfer engine, tunnel, idle lock
  types/               domain model
```

The store's actions mirror what a native sync engine would expose, so the UI can later be connected to the real local-first core without redesigning screens.
