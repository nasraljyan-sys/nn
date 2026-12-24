#!/bin/sh
# Makes reel.mp4 (1600x720), reel-phone.mp4 (720x880) and their posters from our own scenes only.
# usage: PY=<python with the bpy wheel> sh reel.sh <render dir of the vertical clips> <caption dir> <work dir> <public/media dir>
#   <render dir>: made by scenes/studio.py and scenes/others.py, one folder per shot; <caption dir>: made by captions.cjs
# About 40 minutes on four free cores. Finished pictures are skipped, so it can be stopped and started again.
# WALL=1.0 renders the 3D take at full size instead of three quarters (about twice the time).
set -e; here=$(cd "$(dirname "$0")" && pwd); R=$1; CAP=$2; W=$3; OUT=$4; B="nice -n 19 ${PY:-python3}"; S="$here/scenes"
[ -d "$W/clips/p01" ] || python3 "$here/reel_clips.py" "$R" "$CAP" "$W/clips"
for m in ${MODES:-wide tall}; do
  if [ $m = wide ]; then shot=reel; w=1600; h=720; ww=1200; wh=540; border=.26,.75,.14,.70; else shot=tall; w=720; h=880; ww=540; wh=660; border=.04,.96,.28,.70; fi
  # the episode: one clean plate of the set, then only the part of it that moves, at 8 pictures a second
  $B "$S/wide.py" studio:$shot "[0]" "$W/plate-$m" $w $h 24 8
  BORDER=$border $B "$S/wide.py" studio:$shot "range(48)" "$W/part-$m" $w $h 8 8
  python3 "$here/reel_plate.py" $m "$W"
  # the wide sets behind the quick cuts, one picture each
  for x in "coffee 1.7" "football 1.62" "desert 1.5" "burger 3.5" "phone 2.4"; do set -- $x; T0=$2 $B "$S/wide.py" $1:$shot "[0]" "$W/ins-$m-$1" $w $h 12 24; done
  # the 3D take
  [ "${WALL:-.75}" = 1.0 ] && ww=$w && wh=$h
  # (every picture is rendered. EVERY=2 renders half of the slow drift and lets reel.py fill the rest: quicker, but it tore small blocks out of the clips)
  $B "$S/wall.py" $m 56 103 "$W/clips" "$W/epi-$m" "$W/wall-$m" $ww $wh ${SPP:-7}
  EVERY=${EVERY:-1} $B "$S/wall.py" $m 104 199 "$W/clips" "$W/epi-$m" "$W/wall-$m" $ww $wh ${SPP:-7}
  python3 "$here/reel.py" $m "$W" "$CAP" "$OUT"
done
