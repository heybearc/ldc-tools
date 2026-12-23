#!/usr/bin/env bash
# LDC Tools published release gate (D-066 / D-076).
# A fixed behavioral set, plus the area the change touched.
# Page-load smoke is not the gate.
#
# Usage:
#   RELEASE_BASE_URL=http://10.92.3.25:3001 bash scripts/release-test.sh gate
#   BASE_REV=<sha> bash scripts/release-test.sh detect
# Areas: gate directory volunteers admin auth work chat processes projects mail full

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/frontend"

GATE=(
  tests/release-gate/directory-overview.spec.ts
)

area_files() {
  case "$1" in
    gate) ;;
    directory) ;;
    volunteers)
      echo tests/volunteers.spec.ts
      ;;
    admin)
      echo tests/admin-functions.spec.ts
      ;;
    auth)
      echo tests/release-gate/auth.spec.ts
      ;;
    work)
      cat <<'EOF'
tests/release-gate/generated-release-available-work.spec.ts
tests/release-gate/generated-release-work-assign.spec.ts
tests/release-gate/generated-release-work-start.spec.ts
EOF
      ;;
    chat)
      cat <<'EOF'
tests/release-gate/generated-release-chat-links.spec.ts
tests/release-gate/generated-release-chat-archive.spec.ts
EOF
      ;;
    processes)
      cat <<'EOF'
tests/release-gate/generated-release-processes.spec.ts
tests/release-gate/generated-release-process-task-order.spec.ts
EOF
      ;;
    projects)
      cat <<'EOF'
tests/release-gate/generated-release-projects.spec.ts
tests/release-gate/generated-release-project-schedule.spec.ts
EOF
      ;;
    mail)
      echo tests/release-gate/generated-release-cloudigan-mail.spec.ts
      ;;
    *)
      echo "Unknown area: $1" >&2
      echo "Areas: gate directory volunteers admin auth work chat processes projects mail full" >&2
      exit 2
      ;;
  esac
}

detect_areas() {
  local rev="${BASE_REV:-}"
  local files areas=()
  if [ -z "$rev" ]; then
    echo gate
    return
  fi
  files="$(git -C "$ROOT" diff --name-only "${rev}..HEAD" || true)"
  if printf '%s\n' "$files" | grep -Eq 'prisma/schema\.prisma|prisma/migrations/|src/app/auth/|src/lib/auth|src/app/api/auth/|app/login/|lib/auth/|app/api/auth/'; then
    echo full
    return
  fi
  if printf '%s\n' "$files" | grep -Eq 'trade-teams/|src/app/trade-teams|src/app/contacts|src/app/api/v1/trade-teams|src/lib/project-personnel'; then
    areas+=(directory)
  fi
  if printf '%s\n' "$files" | grep -Eq 'volunteers/|src/app/volunteers|src/app/api/v1/volunteers'; then
    areas+=(volunteers)
  fi
  if printf '%s\n' "$files" | grep -Eq '/admin/|src/app/admin|src/app/api/v1/admin'; then
    areas+=(admin)
  fi
  if printf '%s\n' "$files" | grep -Eq 'src/app/work|src/app/my-work|src/app/api/v1/work|src/lib/work-|work-available|work-items'; then
    areas+=(work)
  fi
  if printf '%s\n' "$files" | grep -Eq 'src/app/chat|src/app/api/v1/chat|src/app/api/v1/mobile/chat|src/lib/chat'; then
    areas+=(chat)
  fi
  if printf '%s\n' "$files" | grep -Eq 'src/app/processes|src/app/api/v1/processes|src/lib/process'; then
    areas+=(processes)
  fi
  if printf '%s\n' "$files" | grep -Eq 'src/app/projects|src/app/api/v1/projects|src/lib/project'; then
    areas+=(projects)
  fi
  if printf '%s\n' "$files" | grep -Eq 'src/lib/mail|src/app/admin/email|src/app/api/v1/admin/email|cloudigan-mail|work-available-notif|work-completion-email'; then
    areas+=(mail)
  fi
  if printf '%s\n' "$files" | grep -Eq 'release-check-cleanup|global-release-cleanup'; then
    areas+=(work chat)
  fi
  if [ "${#areas[@]}" -eq 0 ]; then
    echo gate
  else
    # unique, stable order
    local seen="" out=()
    local a
    for a in "${areas[@]}"; do
      case " $seen " in
        *" $a "*) ;;
        *) seen="$seen $a"; out+=("$a") ;;
      esac
    done
    echo "${out[*]}"
  fi
}

if [ "${1:-}" = "detect" ]; then
  detect_areas
  exit 0
fi

if [ "$#" -eq 0 ]; then
  echo "Usage: scripts/release-test.sh <gate|directory|volunteers|admin|auth|work|chat|processes|projects|mail|full|detect>" >&2
  exit 2
fi

for area in "$@"; do
  if [ "$area" = "full" ]; then
    if [ "$#" -ne 1 ]; then
      echo "full runs alone" >&2
      exit 2
    fi
  else
    area_files "$area" >/dev/null
  fi
done

BASE_URL="${RELEASE_BASE_URL:-${BASE_URL:-}}"
if [ -z "$BASE_URL" ]; then
  echo "Set RELEASE_BASE_URL or BASE_URL to the STANDBY origin" >&2
  exit 2
fi
export BASE_URL

if [ ! -d node_modules/@playwright/test ]; then
  npm install
fi

if [ "$1" = "full" ]; then
  echo "LDC Tools release area: full"
  export CI="${CI:-1}"
  exec npm run test:e2e
fi

PATHS=("${GATE[@]}")
for area in "$@"; do
  if [ "$area" = "gate" ] || [ "$area" = "directory" ]; then
    continue
  fi
  while IFS= read -r file; do
    [ -n "$file" ] || continue
    PATHS+=("$file")
  done < <(area_files "$area")
done

MISSING=0
for file in "${PATHS[@]}"; do
  if [ ! -f "$file" ]; then
    echo "Missing gate file: $file" >&2
    MISSING=1
  fi
done
if [ "$MISSING" -ne 0 ]; then
  exit 1
fi

echo "LDC Tools release area: $* (${#PATHS[@]} files, gate included)"
npx playwright test "${PATHS[@]}" --workers=1
