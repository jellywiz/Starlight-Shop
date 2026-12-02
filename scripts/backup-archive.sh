#!/usr/bin/env bash
# Makes one ENCRYPTED backup archive of the live site: database dump + every product image.
# Used by the daily GitHub job (.github/workflows/backup.yml) and on the maintainer's Mac:
#
#   pnpm backup:archive:live [out-dir]     # default out-dir: backups/
#
# Writes <out-dir>/starlight-backup-<timestamp>.tar.gz.age, encrypted with age for the public
# key(s) in scripts/backup-recipients.txt (one `age1…` key per line).
# Only the matching private key (kept off GitHub, see docs/operations.md "Backups") can open
# it, so the archive is safe to store on GitHub even though the repository is public. The
# unencrypted copy only ever exists in a temporary folder that is deleted on exit.
set -euo pipefail

cd "$(dirname "$0")/.."

OUT_DIR="${1:-backups}"
# Public keys only (safe to commit): scripts/backup-recipients.txt, or BACKUP_AGE_RECIPIENTS.
RECIPIENTS="${BACKUP_AGE_RECIPIENTS:-$(grep -v '^#' scripts/backup-recipients.txt 2>/dev/null || true)}"
if ! grep -q 'age1' <<< "$RECIPIENTS"; then
  echo "No backup public key: add one (age1…) to scripts/backup-recipients.txt" >&2
  exit 1
fi
for tool in age pg_restore tar; do
  if ! command -v "$tool" >/dev/null 2>&1; then
    echo "$tool not found (macOS: brew install age libpq)" >&2
    exit 1
  fi
done

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

BACKUP_ROOT="$WORK" ./scripts/backup.sh
FOLDER="$(find "$WORK" -mindepth 1 -maxdepth 1 -type d | head -n 1)"
NAME="$(basename "$FOLDER")"

# Refuse to store a backup that could not be restored.
pg_restore --list "$FOLDER/db.dump" > "$WORK/toc.txt"
TABLES="$(grep -c ' TABLE DATA ' "$WORK/toc.txt" || true)"
if [ "${TABLES:-0}" -lt 5 ]; then
  echo "The database dump lists only ${TABLES:-0} tables: refusing it" >&2
  exit 1
fi
if [ -n "${S3_BUCKET:-}" ]; then
  node -e '
    const fs = require("node:fs"), path = require("node:path")
    const dir = process.argv[1]
    const { objects } = JSON.parse(fs.readFileSync(path.join(dir, "manifest.json"), "utf8"))
    const bad = objects.filter((o) => {
      try { return fs.statSync(path.join(dir, o.key)).size !== o.size } catch { return true }
    })
    if (bad.length) { console.error(`${bad.length} image(s) missing or incomplete`); process.exit(1) }
    console.log(`Images: ${objects.length} files, all complete`)
  ' "$FOLDER/storage"
fi

ARGS=()
for key in $RECIPIENTS; do
  ARGS+=(-r "$key")
done
mkdir -p "$OUT_DIR"
ARCHIVE="$OUT_DIR/starlight-backup-$NAME.tar.gz.age"
tar -C "$WORK" -czf - "$NAME" | age "${ARGS[@]}" -o "$ARCHIVE"

echo "Database: $TABLES tables"
echo "Encrypted backup: $ARCHIVE ($(du -h "$ARCHIVE" | cut -f1))"
