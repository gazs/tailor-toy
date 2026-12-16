#!/bin/sh
# From the project root with Zig 0.13 on PATH. Inline the tiny module so
# workers and vite-node can instantiate it synchronously, without a fetch.
set -eu
tmp=$(mktemp -d)
trap 'rm -f "$tmp/factor.wasm" "$tmp/"*.o "$tmp/parallel.wasm"; rmdir "$tmp"' EXIT
zig cc -target wasm32-freestanding -O3 -msimd128 -ffp-contract=off -nostdlib \
  -Wl,--no-entry,--export=factor,--export=solve,--export=contact_grid,--export=find_contacts,--export=contact_energy,--export=membrane,--export=bending,--export=__heap_base,--strip-all \
  src/drape/factor.c src/drape/assembly.c src/drape/contacts.c -o "$tmp/factor.wasm"
{
  echo '// Generated from factor.c, assembly.c and contacts.c by sh scripts/build-factor.sh'
  printf "export default '"
  base64 < "$tmp/factor.wasm" | tr -d '\n'
  echo "';"
} > src/drape/factor.generated.ts

# Keep atomics out of the fallback module for non-isolated pages.
for name in factor assembly contacts; do
  zig cc -target wasm32-freestanding -O3 -msimd128 -ffp-contract=off -nostdlib \
    -matomics -mbulk-memory -c "src/drape/$name.c" -o "$tmp/$name.o"
done
zig wasm-ld --no-entry --export=parallel --export=clear_blocks --export=__stack_pointer --import-memory \
  --export-memory --export=__heap_base --export=factor --export=solve --export=membrane \
  --export=bending --export=contact_grid --export=find_contacts --export=contact_energy --shared-memory --max-memory=1073741824 \
  --strip-all "$tmp/"*.o -o "$tmp/parallel.wasm"
{
  echo '// Generated from factor.c, assembly.c and contacts.c by sh scripts/build-factor.sh'
  printf "export default '"
  base64 < "$tmp/parallel.wasm" | tr -d '\n'
  echo "';"
} > src/drape/parallel.generated.ts
