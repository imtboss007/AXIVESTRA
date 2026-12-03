# AXIVESTRA — Permanent Brand Identity Standard

Status: **Master identity approved by the product owner on 2026-12-02.**

## 1. Master logo

The permanent AXIVESTRA symbol is the geometric **X inside a dark navy rounded-square frame with a double metallic-gold border**, matching the owner's login-screen reference.

- One diagonal ribbon: electric cyan transitioning to deep blue, running upper-left to lower-right.
- Crossing diagonal ribbon: metallic champagne gold, running lower-left to upper-right.
- Background: deep midnight navy.
- Frame: rounded square with a restrained double gold rim.
- Preserve the X proportions, crossing point, ribbon widths, direction, colours and frame relationship.

## 2. Non-negotiable brand rules

- Do not redraw, rotate, mirror, simplify, replace or reinterpret the master X.
- Do not add a gradient tile behind the logo or place it on a contrasting bright-blue tile.
- Do not crop the frame or stretch the mark.
- Keep the mark centred and fully visible with `contain` sizing.
- Use the same master asset in web, login/signup, Android, Windows, favicon, splash/loading and navigation surfaces.
- Wordmark text is separate from the symbol. Use **AXIVESTRA** in uppercase with the existing restrained premium typography.
- Do not create alternate symbols for individual modules.

## 3. Canonical source files

- `public/axivestra-mark.svg` — single source of truth for the master symbol.
- `public/axivestra-logo.svg` — horizontal wordmark lockup embedding the master symbol.
- `scripts/generate-platform-icons.py` — generates Android density/adaptive icons and Windows ICO from the approved geometry.
- `docs/AXIVESTRA-PERMANENT-BRAND-STANDARD.md` — this policy.

Generated icons are derivatives, never independent redesigns. If the master mark changes, update the generator from the same geometry and regenerate all platform outputs.

## 4. Core palette

The master mark includes the reference's blue-gray outer canvas, layered metallic-gold outer frame, dark bevel grooves, navy inset and two crossing ribbons. The entire border is part of the symbol and must never be omitted from adaptive launcher icons.

| Token | Value | Use |
|---|---|---|
| Midnight navy | `#07172B` | Background and frame interior |
| Electric cyan | `#35F0FF` | Blue ribbon highlight |
| Intelligence blue | `#168CFF` | Blue ribbon body |
| Deep blue | `#1552CB` | Blue ribbon shadow |
| Champagne gold | `#FFE9AD` | Gold ribbon highlight |
| Metallic gold | `#E8AD59` | Gold ribbon body |
| Deep bronze | `#A8662C` | Gold ribbon shadow |

## 5. Acceptance checks

- [ ] X direction and crossing match the approved reference.
- [ ] Double gold frame remains intact.
- [ ] Mark remains legible at launcher-icon size.
- [ ] Android adaptive and legacy icons use the same design.
- [ ] Windows icon uses the same design.
- [ ] Login, sidebar, favicon and splash use the canonical asset.
- [ ] No bright-blue backing tile, cropping or distortion.
