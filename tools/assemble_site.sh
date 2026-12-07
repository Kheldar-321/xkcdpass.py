#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

site=${1:-site}
mkdir -p "$site/web"
cp web/index.html web/style.css web/app.mjs web/generator.mjs "$site/web/"
cp xkcdpass.txt xkcdpass-expanded.txt SCOWL-Copyright.txt CCPL-NCSA-4.0.txt "$site/"
printf '%s\n' '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=web/"><title>Secure Password Generator</title></head><body><a href="web/">Open password generator</a></body></html>' > "$site/index.html"
