# SecureSync — Web Prototype

> Your files. Your devices. Your control.

SecureSync is a private, local-first file manager that syncs your phone, laptop and tablet **directly with each other** — over the same Wi-Fi, or through an end-to-end encrypted tunnel when you're away. There is no cloud storage: files live only in SecureSync's private storage on devices you own.

This repository is the **static, interactive web prototype** used to explore and present the product across desktop, tablet and mobile. Every operation is simulated in the browser with demo data.

## Principles the UI is designed around

- **No server, no cloud.** The prototype is a static export. Demo state is kept in this browser's `localStorage` and never sent anywhere.
- **Show only the differences.** Devices compare file lists (metadata), and each device sees only what it is missing — as previews, newest first. You choose what to import.
- **Keys stay home.** Encryption keys are created and kept on the device that encrypted a file. They are not shared with the file, and they are retained even after the file is deleted.
- **Two-way trust.** Pairing and tunnels require approval on both sides and a matching security fingerprint.
- **Hidden from the system.** Files sit in app-controlled storage, not in the OS gallery or file manager, behind a fingerprint / PIN app lock.

## Stack

Next.js (App Router, `output: "export"`) · React · TypeScript · Tailwind CSS v4 · Radix primitives · Lucide · Zustand · Recharts · Sonner · date-fns

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static site in ./out
```

Any credentials work on the login screen. Use the flask icon in the header to switch demo scenarios or reset demo data, and the device switcher in the sidebar to view the app as a different device.

## Structure

```
src/
  app/                 routes (login, onboarding, /app/* screens, design-system)
  components/
    ui/                buttons, cards, badges, dialogs, menus, controls
    common/            page header, stat card, empty state, file & device icons…
    layout/            app shell, sidebar, header, search, lock screen
    files/             shared file representations
  config/navigation.ts sidebar + mobile navigation
  data/                demo seed data and scenarios
  lib/                 manifest comparison (sync.ts), formatters
  store/               persisted demo store
  types/               domain model
```

## Screens

Overview · My Files · Devices · Synchronization · Secure Vault · Key Manager · Secure Tunnel · Transfers · Shared Files · Activity · Settings (Account, Security, Storage) · Organization · Members & Teams · Security Policies · Infrastructure · Login · Onboarding · Design system
