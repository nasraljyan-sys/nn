#!/bin/sh
# The landscape stills w-*.jpg: rendered at 1600x900 with Blender (Cycles, CPU), finished and saved at 1280x720.
# usage: PY=<python with the bpy wheel> sh stills.sh <work dir> <public/media dir>
# About a minute a picture on four cores. No stock, no paid service, no words in any picture.
here=$(cd "$(dirname "$0")" && pwd); W=$1; OUT=$2; PY=${PY:-python3}
for x in "studio 14 .30" "coffee 30 .25" "football 14 .45" "desert 31 .55" "burger 48 .20" "phone 40 .45"; do
  set -- $x
  "$PY" "$here/scenes/wide.py" "$1:still" "[$2]" "$W/still-$1" 1600 900 ${SAMPLES:-72}
  python3 "$here/finish.py" "$W/still-$1/$(printf %03d "$2").png" "$OUT/w-$1.jpg" 1280 720 "$3"
done
