#!/bin/sh
# Makes reel.mp4 (1600x720), reel-phone.mp4 (720x880) and their posters from our own scenes. About 1.5 to 2 hours on four cores.
# usage: PY=<python with the bpy wheel> sh reel.sh <render dir of the vertical clips> <caption dir> <work dir> <public/media dir>
#   <render dir>: scenes/studio.py and scenes/others.py, one folder per shot; <caption dir>: captions.cjs
# Every step skips what is already there, so it can be stopped and started again.
set -e; here=$(cd "$(dirname "$0")" && pwd); R=$1; CAP=$2; W=$3; OUT=$4; PY=${PY:-python3}; SPP=${SPP:-10}
[ -d "$W/clips/p01" ] || python3 "$here/reel_clips.py" "$R" "$CAP" "$W/clips"
for m in ${MODES:-wide tall}; do
  if [ $m = wide ]; then shot=reel; w=1600; h=720; else shot=tall; w=720; h=880; fi
  T0=0 "$PY" "$here/scenes/wide.py" studio:$shot "list(range(116,170))+list(range(0,116))" "$W/epi-$m" $w $h $SPP 24
  for x in "coffee 1.2" "football 1.3" "desert 1.0" "burger 2.8" "phone 1.8"; do set -- $x; T0=$2 "$PY" "$here/scenes/wide.py" $1:$shot "range(33)" "$W/ins-$m-$1" $w $h $SPP 24; done
  "$PY" "$here/scenes/wall.py" $m 58 236 "$W/clips" "$W/epi-$m" "$W/wall-$m" $w $h ${WSPP:-28}
  python3 "$here/reel.py" $m "$W" "$CAP" "$OUT"
done
