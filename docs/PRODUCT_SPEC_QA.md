# SecureSync — Product Feasibility, Approach & Tech Stack (Q&A)

> The web app in this repository is a **prototype**. This document defines what the real product
> will be: a cross-platform, end-to-end encrypted **secure wallet + sync** app for every device a user
> owns (iOS, Android, Windows, macOS, Linux, tablets).
>
> Each question is answered in the same format:
> **Feasible? / Complexity → Best & optimized approach (fast + secure) → Best tech stack.**
>
> Questions are ordered by **priority** (most important first). Original questions that mixed
> several ideas have been split, and duplicates have been merged.

---

## Contents

| # | Question | Feasible | Complexity |
|---|----------|----------|------------|
| 1 | Zero-knowledge encryption with a unique key per file/folder | Yes | High |
| 2 | Fast, offline, cable-free LAN transfer (same Wi-Fi / hotspot) | Yes | High |
| 3 | Secure device pairing with trust levels (own device vs. selective share) | Yes | Medium–High |
| 4 | "Missing files" comparison between paired devices | Yes | Medium–High |
| 5 | Browse & preview a paired device's files without downloading, then pick what to pull | Yes | High |
| 6 | Remote device-to-device transfer through a relay that cannot read or store files | Yes | Very High |
| 7 | Sharing the decryption key after a remote transfer | Yes | Medium |
| 8 | One cross-platform file-manager app (phones, tablets, laptops) | Yes | High |
| 9 | Wallet isolation — vault content visible only inside the app | Yes (with OS limits) | Medium |
| 10 | Import choice: "Encrypt" vs. "Plain copy" | Yes | Low–Medium |
| 11 | "Move" instead of copy — removing the original after import | Yes (with OS prompts) | Medium |
| 12 | Automatic file-type categorization (Videos, Photos, Docs…) | Yes | Low |
| 13 | Folder import kept as a folder | Yes | Low |
| 14 | Should there be a website? | Yes — but not for files | Low |
| 15 | What should the website show for the business? | — | Low |
| 16 | Should there be a web app that opens/transfers files in the browser? | Partially | Medium |

At the end: [Overall architecture](#overall-architecture), [Recommended full tech stack](#recommended-full-tech-stack) and [Suggested build order](#suggested-build-order).

---

## 1. Can every file/folder be encrypted with its own unique key, so that only someone with that key can ever open it — not even our servers?

**Yes, feasible. Complexity: High** (the crypto itself is well-understood; key management, recovery and multi-device access are the hard part).

### Best & optimized approach

Use a **layered key hierarchy** (envelope encryption) — the same model used by 1Password, Signal and Apple's iCloud Advanced Data Protection:

```
User passphrase / device biometrics
        │  Argon2id (memory-hard KDF)
        ▼
Vault Master Key (KEK)  ── stored only in the OS secure keystore (Secure Enclave / StrongBox / TPM)
        │  wraps
        ▼
Per-file / per-folder Data Encryption Key (DEK)  ── random 256-bit, generated at import
        │  encrypts
        ▼
File content (chunked, authenticated) + encrypted metadata (name, size, type, thumbnail)
```

- **A unique random 256-bit key per file or folder (DEK).** The DEK is never stored in plain form —
  it is *wrapped* (encrypted) by the vault master key and stored next to the file header.
- **Sharing a file = sharing only its DEK**, never the master key. One leaked share key exposes one
  file/folder, nothing else.
- **Folder keys:** a folder has its own key; files inside are wrapped by the folder key, so sharing a
  folder grants exactly that subtree.
- **Chunked streaming encryption** (e.g. 1–4 MB chunks, each authenticated with a nonce + chunk
  index, last-chunk flag). This lets you encrypt/decrypt multi-GB files without loading them into RAM,
  resume transfers, seek inside videos, and detect truncation or reordering.
- **Cipher choice for speed:** AES-256-GCM on devices with hardware AES (all modern x86 with AES-NI,
  ARMv8 phones) — multiple GB/s. XChaCha20-Poly1305 as a fallback on devices without it. Both are
  authenticated (tamper-proof).
- **Encrypt metadata too** — file names, sizes (pad them), types and thumbnails, otherwise names alone
  leak sensitive information.
- **Multi-device access to your own vault:** each device has its own identity key pair (X25519 /
  Ed25519). When a new device is paired, the master key is wrapped to that device's public key.
  Removing a device = rotate the master key and re-wrap DEKs (cheap — DEKs don't change, files don't
  need re-encryption).
- **Recovery:** offer a printable **recovery key** (24 words) at setup. Be honest in the UI: if the
  user loses every device *and* the recovery key, the data is gone — that is the price of zero-knowledge.
- **Never roll your own crypto.** Use audited libraries and a documented file format.

### Best tech stack
- **Core crypto in Rust:** `RustCrypto` (`aes-gcm`, `chacha20poly1305`), `argon2`, `x25519-dalek`,
  `ed25519-dalek`, `blake3` for hashing — or `libsodium` (`secretstream`) via bindings.
- **File format:** model on the audited **`age`** format (STREAM construction) or libsodium
  `secretstream`.
- **Key storage:** iOS/macOS Keychain + Secure Enclave, Android Keystore (StrongBox), Windows DPAPI /
  TPM (CNG), Linux Secret Service (libsecret) with TPM where present.
- **Index DB:** SQLite encrypted with **SQLCipher**.

---

## 2. Can users transfer GBs of files in minutes between their own devices with no internet and no cable — only the same Wi-Fi or a phone hotspot?

**Yes, feasible. Complexity: High.** This is the product's headline feature and is proven by apps
like LocalSend, AirDrop and Nearby Share. Real-world speed on Wi-Fi 5/6: roughly **30–120 MB/s**,
i.e. **1 GB in ~10–35 seconds**, 10 GB in a few minutes.

### Best & optimized approach
- **Discovery:** mDNS / DNS-SD (Bonjour) advertising a `_securesync._udp` service, with a UDP
  multicast/broadcast fallback, plus **QR code / manual IP** as a last resort (some routers and
  public Wi-Fi block multicast or isolate clients).
- **Transport: QUIC over UDP** — built-in TLS 1.3 encryption, multiple parallel streams without
  head-of-line blocking, fast connection setup, and connection migration when the IP changes.
- **Mutual authentication with pinned device keys** — each device presents its own certificate
  derived from its identity key; connections are accepted only from paired devices (no CA, no
  passwords on the wire).
- **Double encryption is not needed for vault files:** files are *already* encrypted at rest with
  their DEK (Q1), so send the ciphertext chunks as-is over the encrypted QUIC channel — no
  decrypt/re-encrypt cost on the sender.
- **Speed techniques:**
  - Split large files into chunks and send over **several parallel streams**.
  - **Content-addressed chunks (BLAKE3 hashes)** → skip chunks the receiver already has
    (deduplication, instant resume after a dropped connection).
  - Large socket buffers, tuned congestion control, zero-copy file reads (memory-mapped / `sendfile`
    where possible).
  - Hardware-accelerated AES + BLAKE3 (SIMD) so crypto never becomes the bottleneck.
- **Hotspot mode:** works as-is (the hotspot is just a LAN). Optional extras: **Wi-Fi Direct** on
  Android and **MultipeerConnectivity** on Apple devices for when no router exists at all.
- **Mobile constraints to plan for:** iOS requires the *Local Network* permission and limits
  background execution (keep the app in foreground or use background URLSession-style tasks);
  Android needs a foreground service for long transfers.

### Best tech stack
- **Rust:** `quinn` (QUIC), `rustls`, `mdns-sd` for discovery, `tokio` async runtime.
- Alternative all-in-one: **`iroh`** (Rust, QUIC-based P2P with built-in LAN discovery, hole-punching
  and relays) — it also solves Q6, so one transport layer covers both LAN and remote.
- Native bridges: Android `WifiP2pManager`, Apple `MultipeerConnectivity` (optional).

---

## 3. How should users pair devices securely, and how do we support two trust levels — "my own device" (full sync) vs. "selective share" (only chosen files)?

**Yes, feasible. Complexity: Medium–High.**

### Best & optimized approach
- **Pairing ceremony (prevents man-in-the-middle):**
  1. Device A shows a **QR code** containing its public-key fingerprint + a one-time pairing token.
  2. Device B scans it (or types a short code), and both run a **PAKE** (SPAKE2 / CPace) or Noise
     `XX` handshake bound to that token.
  3. Both screens show the same **6-digit / emoji safety code** for the user to confirm.
  4. Each device stores the other's public key permanently — future connections are automatic and
     authenticated by key, not by network name or IP.
- **Trust level chosen at pairing time** (changeable later):
  - **Trusted (my device):** receives the vault master key (wrapped to its public key) → can see the
    full file list, the "missing files" view, and sync everything.
  - **Selective share:** never receives the master key; it only receives the DEKs of the specific
    files/folders the owner chooses. It cannot see the rest of the vault list at all.
- **Revocation:** unpairing a device deletes its trust record, rotates the master key (for trusted
  devices) and invalidates its shares. Show a clear device list with "last seen" and "revoke".
- **Optional:** require biometric/PIN confirmation on the owner's device before a new trusted device
  is accepted.

### Best tech stack
- `snow` (Noise Protocol, Rust) or `spake2` crate; Ed25519 device identity keys.
- QR: `qrcode` (generate) + platform camera scanner (ML Kit / AVFoundation, or `mobile_scanner` in Flutter).

---

## 4. Can each paired device show exactly which files it is missing compared with the other device(s)?

**Yes, feasible. Complexity: Medium–High** (the comparison is easy; doing it fast for 100k+ files
and handling renames/edits/conflicts is the real work).

### Best & optimized approach
- Each device keeps a **local manifest** in SQLite: `file_id, content_hash (BLAKE3), size, modified,
  category, folder_path, version`.
- **Fast diffing with a Merkle tree** (hash of hashes per folder / category). Devices compare root
  hashes first; only subtrees that differ are exchanged. Two identical vaults compare in one
  round-trip, even with millions of files.
- **Identity by content hash, not file name** → a renamed or moved file is not reported as missing,
  and identical files are never transferred twice.
- **Version vectors** per file to detect edits and conflicts ("edited on both devices") instead of
  silently overwriting.
- The manifest exchanged between devices is **encrypted metadata** — only trusted devices
  (Q3) can read names; selective-share devices only see entries shared with them.
- Missing-file list is computed incrementally and updated live when either device adds a file.

### Best tech stack
- `blake3`, SQLite (SQLCipher), a Merkle-tree/manifest module in the Rust core.
- Reference designs to study: Syncthing's Block Exchange Protocol, Git's tree objects.

---

## 5. Can a user browse and preview another paired device's files (without downloading them), select the ones they want, and download only those — in a dedicated window because the list can be huge?

**Yes, feasible. Complexity: High.**

### Best & optimized approach
- **Separate "Remote device" window/screen** showing only the *missing* files (from Q4), grouped by
  category, with search, filters (type, size, date) and multi-select.
- **Virtualized / paginated list** — render only visible rows; fetch the manifest in pages
  (cursor-based) so 100k files open instantly.
- **Preview without full download:**
  - The source device generates **thumbnails and short previews once at import** (image thumbs,
    video poster frame + low-bitrate preview, first page of PDFs, waveform for audio). These are
    stored *encrypted* and sent on demand (a few KB each).
  - **Streaming preview** of a full video/audio/PDF via **range requests over QUIC** — the viewer
    decrypts chunks in memory and plays them; nothing is written to disk unless the user taps
    "Download".
- **Selective pull:** selected files go into a **transfer queue** with priority, pause/resume,
  per-file progress, and integrity verification (hash check) on completion.
- Previews decrypted only in memory; screenshots of previews can be blocked on Android
  (`FLAG_SECURE`) and obscured on iOS when the app is backgrounded.

### Best tech stack
- Thumbnails: platform-native image/video decoders (AVFoundation, MediaCodec / MediaMetadataRetriever,
  Windows Media Foundation) or `ffmpeg` (desktop) via the Rust core.
- UI: Flutter `ListView.builder` / `SliverList` (virtualized), or a native multi-window desktop shell.
- Transport: QUIC streams (`quinn` / `iroh`) with a small request/response protocol (protobuf or
  `postcard`).

---

## 6. Can we transfer files between two remote devices (different networks) through our server, without the server ever being able to read or store them?

**Yes, feasible. Complexity: Very High** (NAT traversal, relay infrastructure, cost and abuse
prevention).

### Best & optimized approach
- **Peer-to-peer first, relay only as a fallback:**
  1. Both devices connect to a lightweight **signaling server** that only exchanges connection info.
  2. They attempt a **direct connection via NAT hole-punching** (works for most home/mobile networks)
     — fastest and costs nothing.
  3. If that fails (strict corporate/carrier NAT), traffic flows through a **stateless relay** that
     forwards encrypted packets in memory and **never writes them to disk**.
- **End-to-end encryption independent of the server:**
  - Before transfer, the sender generates a **fresh one-time key** for the file (as you described),
    encrypts it in chunks locally, and only ciphertext leaves the device.
  - The transport session itself is also E2E (QUIC/TLS or Noise between the two device keys), so the
    relay sees only encrypted packets — not even file names or sizes (pad them).
  - **Important — server MITM protection:** because the server introduces the two devices, it must
    not be able to swap public keys. Devices must already be paired (Q3) or verify a safety code;
    otherwise "the server can't read it" is not actually guaranteed.
- **Streaming, not storing:** chunks flow sender → relay → receiver with **backpressure** (sender only
  sends as fast as the receiver consumes). Both devices must be online at the same time — this is
  the trade-off for storing nothing.
- **Resume:** chunk hashes let an interrupted multi-GB transfer resume from the last confirmed chunk.
- **Server hardening:** no logs of content, minimal metadata (rate-limit, auth tokens, bandwidth
  quotas to prevent abuse and control cost), short-lived session IDs, open-source relay code to earn
  trust, regular third-party audit.

### Best tech stack
- **Option A (recommended): `iroh`** — QUIC P2P with hole-punching and self-hostable relay servers;
  same library as LAN (Q2), so one transport for everything.
- **Option B: WebRTC data channels** (`webrtc-rs` / libwebrtc) + STUN/TURN (`coturn`) — also lets a
  browser participate (Q16).
- **Signaling/control server:** Rust (`axum`) or Go, WebSocket, Redis for ephemeral presence, Postgres
  only for accounts/devices/billing (never files or keys).
- Deploy relays in several regions (Fly.io / Hetzner / AWS) behind anycast or geo-DNS.

---

## 7. After a remote transfer, how does the receiver get the decryption key — and how do we keep that key safe?

**Yes, feasible. Complexity: Medium.**

> **Quality note on the original idea:** "share the key after the transfer" is good (it separates the
> data from the key), but if the key is pasted into a chat or sent through our own server in plain
> form, the security promise breaks. The improved design below keeps the same idea while making it safe.

### Best & optimized approach
- **Default — automatic & secure (paired devices / known contacts):** the sender wraps the file key
  with the **recipient's public key** (X25519 ECDH). Only the recipient's device can unwrap it. The
  wrapped key can travel with the file or later — the server still cannot read it. No manual
  copying.
- **"Release key later" mode (your idea):** the file is transferred encrypted; the sender explicitly
  taps **"Release key"** when ready (e.g. after payment or confirmation). The key is then sent wrapped
  to the recipient's public key. Until then the receiver only holds unreadable ciphertext.
- **Out-of-band mode (unknown recipient):** show the key as a **QR code or a short passphrase** to be
  shared through a *different* channel (in person, phone call). If a link is used, put the key in the
  URL **fragment** (`#key=…`), which browsers never send to servers.
- **Controls for the sender:** key expiry, one-time use, revoke before release, and an audit entry
  ("key released to Device X at 14:02").
- The sender's local key store keeps the key (as you specified); nothing is persisted on the server.

### Best tech stack
- X25519 + HKDF + AES-GCM key wrapping (or `age` recipients / HPKE — RFC 9180).
- QR / passphrase encoding: BIP-39-style word lists for human-friendly keys.

---

## 8. Can SecureSync be a single file-manager app across iOS, Android, Windows, macOS, Linux and tablets?

**Yes, feasible. Complexity: High** (five platforms, each with its own file-system and background rules).

### Best & optimized approach
- **One shared core, thin native-feeling UI.** Put *all* security-critical and performance-critical
  logic (crypto, vault format, indexing, sync, transport) in a single **Rust core library**, compiled
  for every platform. The UI layer only displays state and calls the core.
  - One implementation of crypto = one thing to audit; identical behaviour everywhere.
- UI built once with a cross-platform framework, with adaptive layouts: bottom navigation on phones,
  sidebar + multi-window on tablets/desktop.
- Per-platform integrations: share-sheet / "Open in SecureSync" on mobile, drag-and-drop and context
  menu on desktop, system file pickers everywhere.

### Best tech stack
- **Recommended: Flutter (UI) + Rust core via `flutter_rust_bridge`.** One UI codebase for
  iOS/Android/Windows/macOS/Linux/tablets, near-native performance; proven by LocalSend for exactly
  this kind of app.
- Alternative: **Tauri 2 (web UI) + Rust** — lets you reuse this Next.js prototype's React UI, but its
  mobile support is younger.
- Alternative for maximum native feel: Kotlin Multiplatform/Compose + SwiftUI with the same Rust core
  via **UniFFI** — more work, best platform polish.

---

## 9. Can files stored in the wallet be visible only inside SecureSync and nowhere else on the device (gallery, other file managers, other apps)?

**Yes, feasible — with honest OS limits. Complexity: Medium.**

### Best & optimized approach
- Store everything in the **app-private sandbox**: iOS app container, Android internal storage
  (`filesDir` — not shared/MediaStore storage), desktop per-user app-data folder.
- **Store everything encrypted at rest** with random blob names (e.g. `3f9a…c1.blob`) — so even on
  desktop (where admin/root or another app *can* read the folder) or a rooted phone, other apps only
  see meaningless ciphertext. No gallery or media scanner will ever index it (`.nomedia` on Android
  as an extra guard).
- Files are decrypted **only in memory** or into a temporary, app-private cache that is wiped when the
  viewer closes. "Open in another app" / "Export" is an explicit, logged user action.
- **App lock:** biometric / PIN on open and after N minutes in background; hide content in the
  app-switcher; block screenshots of sensitive views (Android `FLAG_SECURE`).
- The wallet never scans or reads the device's normal storage — it only sees what the user
  explicitly imports via the system picker (also satisfies Q-5 of the original list).

### Best tech stack
- Rust core vault (blob store + SQLCipher index), platform secure storage APIs, `local_auth`
  (Flutter) for biometrics.

---

## 10. When importing, can the user choose "Encrypt" or "Just copy (plain)"?

**Yes, feasible. Complexity: Low–Medium.**

> **Quality note:** if "plain copy" means storing the file unencrypted, it can leak on desktop/rooted
> devices and contradicts Q9. Recommended reframing of the two options:

### Best & optimized approach
- **"Standard (vault-protected)"** — always encrypted at rest with the vault key; opens instantly after
  app unlock. This replaces "plain copy" and is still fast thanks to hardware AES.
- **"Locked (extra key)"** — additionally protected by its **own unique key / password** (Q1). Even an
  unlocked app requires that key to open it; this is the item that can be shared with a one-time key.
- Optionally keep a true **"Plain / unprotected"** mode only for non-sensitive files, clearly labelled
  — but default to encrypted.
- Import is a streaming pipeline: read → hash (BLAKE3) → encrypt chunks → write blob → generate
  encrypted thumbnail → index. Runs in the background with progress and can be cancelled.

### Best tech stack
- Rust core import pipeline; platform pickers (`file_picker` in Flutter, `PHPicker` on iOS, Storage
  Access Framework on Android).

---

## 11. Can the app "move" a file into the wallet (keep only one copy) by deleting the original from the normal file manager?

**Yes, feasible — the OS will ask the user to confirm on mobile. Complexity: Medium.**

### Best & optimized approach
- Offer **"Copy"** or **"Move into wallet"** at import. "Move" = import, **verify** the encrypted copy
  (hash check), then delete the original.
- **Platform reality:**
  - **iOS:** deleting from Photos uses `PHPhotoLibrary` and always shows a system confirmation; deleted
    items go to "Recently Deleted" for 30 days — tell the user to empty it.
  - **Android 11+:** `MediaStore.createDeleteRequest` / trash request shows a system dialog. Files from
    the Storage Access Framework can be deleted if the user granted access.
  - **Desktop:** direct deletion (optionally move to OS trash).
- **Be honest about "secure delete":** on SSDs/flash, overwriting the original does not guarantee it is
  unrecoverable (wear-levelling). State this in the UI rather than promising forensic erasure.

### Best tech stack
- Platform APIs above, wrapped in a small plugin per platform; Rust core handles verification.

---

## 12. Can every imported file be placed automatically into the right category (Videos, Photos, Audio, Documents, Archives, Apps, Others)?

**Yes, feasible. Complexity: Low.**

### Best & optimized approach
- Detect type by **magic bytes (file signature) + MIME**, not just the extension (a renamed `.exe`
  should not become a "Photo").
- Use **virtual categories**: the category is a field in the encrypted index, not a physical folder.
  Moving/re-categorizing is instant, and the same view works on every device.
- Standard categories: **Photos, Videos, Audio, Documents, Archives, Apps/Installers, Others**, plus
  smart filters (Recent, Large files, Locked, Shared).
- Allow user overrides and custom tags.

### Best tech stack
- Rust `infer` crate (magic-byte detection) + `mime_guess`; category stored in SQLCipher index.

---

## 13. If a whole folder is imported, can it stay together as a folder (in a "Folders" section) instead of being split by file type?

**Yes, feasible. Complexity: Low.**

### Best & optimized approach
- Folder imports are stored as a **folder entity** preserving the full tree structure, shown only
  under **Folders** (as you specified).
- The folder gets its **own folder key** (Q1), so it can be shared or synced as one unit.
- Optional setting: "Also show files from imported folders in category views" (off by default) —
  achievable for free because categories are virtual (Q12).
- Large folder imports run as a resumable background job with progress.

### Best tech stack
- Same Rust import pipeline; tree stored as parent/child rows in the index.

---

## 14. Since we don't store files on servers, should SecureSync have a website at all?

**Yes — a website is strongly recommended, just not one that stores or shows files. Complexity: Low.**

### Why
- Users need a trusted place to **download** the apps and verify they are official (checksums/signatures).
- A security product sells on **trust and transparency** — the website is where you prove the
  zero-knowledge claim.
- Business customers need **accounts, billing, and device/team administration** — all of which work
  with metadata only, never file content.
- SEO and app-store traffic for discovery.

### Best tech stack
- **Next.js (static export) + Tailwind** — reuse this prototype's design system; host on
  Vercel/Cloudflare Pages.

---

## 15. What should the website show for the business?

### Recommended pages
1. **Home / hero:** "Your files, on all your devices — encrypted, offline, never on our servers."
   Short demo video of a LAN transfer.
2. **How it works:** diagrams of LAN sync, pairing, and the zero-knowledge relay (what the server can
   and cannot see).
3. **Security:** whitepaper, encryption design, open-source core/relay, third-party audit reports,
   bug-bounty program, transparency report ("we have no files to hand over").
4. **Download:** all platforms, app-store links, signed installers with checksums.
5. **Pricing:** Free (LAN sync + limited devices), Pro (unlimited devices, remote relay transfers,
   larger limits), Business (admin console, policies, SSO).
6. **Business / Teams admin console (web):** members, device approvals, policies, audit log —
   the existing prototype pages already cover this. Shows metadata only.
7. **Interactive demo:** the current web prototype, clearly labelled as a demo with sample data.
8. **Docs / Help, Blog, Privacy policy, Terms.**

---

## 16. Should there be a web app that can open or receive files in the browser?

**Partially feasible. Complexity: Medium.** Recommendation: **not for the vault**; optionally a
**one-time "receive in browser"** page later.

### Best & optimized approach
- **Do not offer vault access in the browser.** Web-delivered crypto code can be changed by whoever
  controls the server on any page load, which weakens the zero-knowledge promise; browsers also lack
  secure key storage and struggle with multi-GB files.
- **Optional later feature:** a recipient *without* the app can receive a one-time transfer in the
  browser — WebRTC data channel + WebCrypto decryption, key in the URL fragment (Q7), file streamed
  straight to disk (File System Access API / StreamSaver). Push them to install the app for anything
  ongoing.

### Best tech stack
- WebRTC + WebCrypto (AES-GCM) + Service Worker streaming download; same signaling server as Q6.

---

## Overall architecture

```
┌──────────────────────────── Device (iOS / Android / Windows / macOS / Linux) ───────────────────────────┐
│  Flutter UI  (file manager, categories, folders, remote-device window, transfer queue, settings)        │
│        │ flutter_rust_bridge                                                                              │
│  Rust Core                                                                                               │
│   ├─ Crypto & key hierarchy  (Argon2id, AES-256-GCM / XChaCha20, X25519, Ed25519, BLAKE3)               │
│   ├─ Vault store             (encrypted blobs + SQLCipher index, thumbnails, categories, folders)       │
│   ├─ Sync engine             (manifests, Merkle diff, version vectors, missing-files, transfer queue)   │
│   └─ Transport               (iroh/QUIC: mDNS LAN discovery, hole-punching, relay fallback)             │
│  OS: Keychain/Secure Enclave · Android Keystore · TPM/DPAPI · libsecret                                  │
└──────────────────────────────────────────────────────────────────────────────────────────────────────────┘
            ▲  same Wi-Fi / hotspot: direct QUIC (no internet)            ▲
            │                                                              │
            └────── internet: P2P hole-punch ──or── stateless relay ──────┘
                                     (sees only ciphertext, stores nothing)

Cloud (metadata only): signaling + relay (Rust) · accounts/billing/devices (Postgres) · website (Next.js)
```

## Recommended full tech stack

| Layer | Choice |
|-------|--------|
| App UI (all platforms) | **Flutter** (Dart) |
| Shared core | **Rust** via `flutter_rust_bridge` (or UniFFI for native UIs) |
| Crypto | RustCrypto / libsodium: AES-256-GCM, XChaCha20-Poly1305, X25519, Ed25519, Argon2id, BLAKE3, HPKE |
| Local database | SQLite + **SQLCipher** |
| LAN + remote transport | **iroh** (QUIC, mDNS, hole-punching, relays) — alt: `quinn` + `mdns-sd` + WebRTC/TURN |
| Pairing | QR + Noise/SPAKE2 + safety-code verification |
| Key storage | Secure Enclave / Keychain, Android Keystore (StrongBox), TPM / DPAPI, libsecret |
| Backend (signaling, relay, accounts) | Rust (`axum`, `tokio`) or Go; Redis (ephemeral presence); PostgreSQL (accounts/billing only) |
| Website & admin console | Next.js + Tailwind (this repo) |
| Infra | Multi-region relays (Fly.io / Hetzner / AWS), Cloudflare for website |
| Quality & trust | Fuzzing (`cargo-fuzz`), external crypto audit, open-source core & relay, reproducible builds |

## Suggested build order

1. **Rust core:** vault format, key hierarchy, import pipeline, categories/folders (Q1, Q9–Q13).
2. **Flutter app shell** on Android + desktop first (fastest iteration), then iOS (Q8).
3. **Pairing + LAN transfer** (Q2, Q3) — the headline feature; benchmark GB transfers early.
4. **Missing-files diff + remote-device window with previews** (Q4, Q5).
5. **Remote transfer via P2P/relay + key release** (Q6, Q7).
6. **Website, pricing, business console** (Q14–Q15); browser receive (Q16) only if demand exists.
7. **External security audit** before public launch.
