# NxtUpdate

## What it is

NxtUpdate is a free, MIT-licensed command-line tool for macOS that detects the package managers already installed (Homebrew, Node globals via npm/pnpm/Yarn/Bun, Python via pip, Cargo, macOS `softwareupdate`), lists what is outdated, and updates them from one terminal interface (`nxtupdate`) or direct commands (`scan`, `list`, `update`, `tui`). It runs on Bun 1.0+ and is installed with `npm install -g nxtupdate` or `bun add -g nxtupdate`.

## Who it is for

Developers on a Mac who juggle several package managers and want one command to see and apply updates, without a config file.

## Surfaces

- `public/index.html`: the landing page (Persuade). Static, served by a Cloudflare Worker.
- `/docs`: documentation served by Docs7 from `docs/`, reverse-proxied by the Worker. Not styled here.

## Product truths to keep

- macOS only, Bun 1.0+ runtime required for both install methods.
- Missing managers are ignored; nothing is installed for you.
- Python inside a virtualenv or an externally managed environment (PEP 668) is skipped, never forced.
- Cargo listing needs `cargo-install-update`.
- macOS updates may ask for the administrator password; `--no-sudo` leaves them out.
- `--dry-run` writes nothing.
- No invented metrics, users or testimonials.

## Brand commitments

- Name: NxtUpdate (command `nxtupdate`). Made by scorpion7slayer, part of nxtaigen.com.
- Favicon: dark rounded terminal with a teal package and an orange refresh arrow. The orange is the brand accent.
- Visual language: the owner's house style (neutral grey ground, 20px cards, one sans in semibold, colour carried by content, light and dark themes with a three-state toggle).
- Site copy in English.
