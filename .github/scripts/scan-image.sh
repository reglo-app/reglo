#!/usr/bin/env bash
# CYB-03: scan a Docker image for known vulnerabilities with Trivy.
#
# Usage: scan-image.sh <image> <report-file>
#
# Writes every HIGH and CRITICAL finding to <report-file> (kept as a CI
# artifact), then fails if a CRITICAL vulnerability has a fixed version.
# Exceptions go in .trivyignore, see "Dependency scans" in CONTRIBUTING.md.
set -euo pipefail

if [ "$#" -ne 2 ]; then
    echo "Usage: $0 <image> <report-file>" >&2
    exit 2
fi
image="$1"
report="$2"

# Pinned by digest: a moved tag cannot change what runs in our CI.
TRIVY_IMAGE="aquasec/trivy:0.69.3@sha256:bcc376de8d77cfe086a917230e818dc9f8528e3c852f7b1aff648949b6258d1c"
cache_dir="${TRIVY_CACHE_DIR:-$HOME/.cache/trivy}"
mkdir -p "$cache_dir"

trivy() {
    docker run --rm \
        -v /var/run/docker.sock:/var/run/docker.sock \
        -v "$cache_dir:/root/.cache/trivy" \
        -v "$PWD:/work" -w /work \
        "$TRIVY_IMAGE" "$@"
}

trivy image --quiet --scanners vuln --ignorefile .trivyignore \
    --severity HIGH,CRITICAL --format table --output "$report" "$image"
cat "$report"

trivy image --quiet --scanners vuln --ignorefile .trivyignore --skip-db-update \
    --severity CRITICAL --ignore-unfixed --exit-code 1 --format table "$image" >/dev/null \
    || {
        echo "::error::$image has a CRITICAL vulnerability with a fix available (see the report above)."
        exit 1
    }
echo "No fixable CRITICAL vulnerability in $image."
