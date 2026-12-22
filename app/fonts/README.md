# Bundled fonts

The site and its share images use Mona Sans, copyright 2022 The Mona Sans Project Authors,
under the SIL Open Font License 1.1 in `OFL-MonaSans.txt`. Source:
[github/mona-sans](https://github.com/github/mona-sans).

These unmodified files were downloaded from Google Fonts (`fonts.gstatic.com`, Mona Sans v4)
on 22 December 2026. They are bundled so that builds never depend on a font service.

| File | Used by |
| --- | --- |
| `mona-sans-latin-variable.woff2`: Latin, weights 200–900 with the width axis | `next/font/local` in `app/layout.tsx` |
| `mona-sans-500.ttf` | `lib/share-image.tsx` |
| `mona-sans-semi-expanded-600.ttf` | `lib/share-image.tsx` |

`next/og` cannot read WOFF2 or variable fonts, so the share images need the two fixed TTF files.

The Manrope and JetBrains Mono files and their licenses belong to the previous design. Nothing
loads them.
