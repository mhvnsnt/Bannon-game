# WWE 2K raw files

Mars's WWE 2K26 / 2K25 raw source files — the complete FitGirl repack bins,
the extracted 2K26 subsets, the CAK toolchain, and the torrent files — kept
in the repo in ≤100 MB pieces (GitHub's per-file limit).

**This repo is ~119 GB.** Do not clone it plain — read
[`2k26-raw/SPARSE_CHECKOUT.md`](2k26-raw/SPARSE_CHECKOUT.md) first.

## What's here

| Path | Contents |
|---|---|
| `2k26-raw/downloads/` | FitGirl bins (fg-01/02/03, split) + setup.exe + MD5/ |
| `2k26-raw/extracted/` | Extracted 2K26 subsets (7,102 files) |
| `2k26-raw/tools/` | CAK toolchain incl. AuroraForge (tarball split) |
| `2k26-raw/torrents/` | Torrent files |
| `2k26-raw/MANIFEST.tsv` | Every original file: path, size, SHA-256, pieces |
| `2k26-raw/PIECES.sha256` | SHA-256 of every piece (`sha256sum -c` it) |
| `2k26-raw/reassemble.sh` | Rebuild the originals (POSIX shell) |
| `2k26-raw/reassemble.py` | Rebuild the originals (Python, Windows-friendly) |
| `2k26-raw/INVENTORY.md` | Full inventory + what was skipped and why |

Totals: 8,652 whole files + 1,171 pieces = 9,823 files, 118.8 GB.

## Reassemble the originals

```sh
cd 2k26-raw
./reassemble.sh            # or: python3 reassemble.py
```

That rebuilds every original file into `./reassembled/` and verifies each
one against its SHA-256 in `MANIFEST.tsv`. Files whose pieces are missing
are reported and skipped (exit code 1).

## What's NOT here (deliberately)

- **7 sparse / incomplete files** — the 2K25 repack (0.4% downloaded) and
  the raw 2K26 CAKs (~11–13% present). Partial files are useless; they stay
  on the VM until complete.
- **2 credential files** (`qb2k-pw.txt`, `qb.log`) — never in a repo.

## Same content, two repos

These files also live in the Bannon repo on branch `muse/2k26-raw`
(`2k26-raw/` directory, same layout, same manifest). Both copies are
identical; either one reassembles to the same originals.

## Split scheme

Piece size is 99,000,000 bytes. Pieces are named
`<original>.partNNN` (zero-padded, `part000` first). Concatenating the
pieces in numeric order reproduces the original byte-for-byte — that's all
`reassemble.sh` does, plus the SHA-256 check.
