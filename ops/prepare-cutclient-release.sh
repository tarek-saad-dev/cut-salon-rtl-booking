#!/usr/bin/env bash
# Build a single isolated candidate. Run as cutclient, never root.
# This does not change systemd, switch traffic, fetch, deploy, or remove other releases.
set -Eeuo pipefail
umask 027
SOURCE=/home/cutclient/app
PARENT=/srv/cut-client/releases
SHA="${1:-}"
DEST="$PARENT/$SHA"
[[ "$(id -un)" == cutclient ]] || { echo "Run as cutclient" >&2; exit 10; }
[[ "$SHA" =~ ^[0-9a-f]{40}$ ]] || { echo "Exact commit SHA required" >&2; exit 11; }
[[ "$(realpath -e "$SOURCE")" == "$SOURCE" && "$(realpath -e "$PARENT")" == "$PARENT" ]] || exit 12
[[ "$(stat -c %u "$PARENT")" == 0 && ! -w "$PARENT" ]] || { echo "Release parent must be root-owned and not writable by cutclient" >&2; exit 13; }
[[ -d "$DEST" && ! -L "$DEST" && "$(realpath -e "$DEST")" == "$DEST" && -O "$DEST" && -w "$DEST" ]] || { echo "Create exact empty candidate directory as cutclient first" >&2; exit 14; }
[[ -z "$(find "$DEST" -mindepth 1 -maxdepth 1 -print -quit)" ]] || { echo "Candidate not empty; refusing overwrite" >&2; exit 15; }
[[ "$(git -C "$SOURCE" rev-parse "$SHA^{commit}")" == "$SHA" ]] || exit 16
# Reject any tracked environment files other than the nonsecret example.
if git -C "$SOURCE" ls-tree --name-only "$SHA" | grep -E '^\.env($|\.)' | grep -vxF '.env.example'; then
  echo "Tracked environment file found; refusing build" >&2
  exit 17
fi
for file in .env .env.local; do
  [[ -f "$SOURCE/$file" && ! -L "$SOURCE/$file" && -r "$SOURCE/$file" ]] || { echo "Missing or unsafe production environment file: $file" >&2; exit 18; }
done
# Isolated archive, no .git, local backup files, npm cache or previous .next.
git -C "$SOURCE" archive --format=tar "$SHA" | tar -xf - -C "$DEST" --no-same-owner --no-same-permissions
for file in .env .env.local; do
  [[ ! -e "$DEST/$file" && ! -L "$DEST/$file" ]] || exit 19
  ln -s "$SOURCE/$file" "$DEST/$file"
done
cd "$DEST"
# Build as unprivileged app user, never in the active service directory.
nice -n 10 npm ci --no-audit --no-fund
nice -n 10 npm run build
test -s .next/BUILD_ID
printf '%s\n' "$SHA" > .cut-release-sha
echo "CANDIDATE READY: $SHA"
du -sh "$DEST" "$DEST/.next" "$DEST/node_modules"
