#!/bin/bash
# ov.sh <tag> <view> <node name> [cropW cropH]
tag="$1"; view="$2"; name="$3"; cw="${4:-520}"; ch="${5:-360}"
out=$(node /tmp/r8work/render.mjs $view /tmp/r8work/iso-$tag.png --only "$name" --overlay 2>/dev/null | grep '^HL')
px=$(echo "$out" | sed -E 's/.*pixels=([0-9]+).*/\1/')
box=$(echo "$out" | sed -E 's/.*bbox=([0-9-]+,[0-9-]+,[0-9-]+,[0-9-]+).*/\1/')
if [ -z "$px" ] || [ "$px" -eq 0 ]; then echo "$tag NONE $name"; exit 0; fi
IFS=, read x1 y1 x2 y2 <<< "$box"
cx=$(( (x1+x2)/2 )); cy=$(( (y1+y2)/2 ))
# pad box to requested aspect and enlarge crop box to max(cw, highlight bbox)
bw=$(( x2-x1 )); bh=$(( y2-y1 ))
w=$(( cw > bw+40 ? cw : bw+40 )); h=$(( ch > bh+30 ? ch : bh+30 ))
x=$(( cx - w/2 )); y=$(( cy - h/2 ))
[ $x -lt 0 ] && x=0; [ $y -lt 0 ] && y=0
[ $((x+w)) -gt 960 ] && x=$((960-w)); [ $((y+h)) -gt 640 ] && y=$((640-h))
[ $x -lt 0 ] && x=0; [ $y -lt 0 ] && y=0
[ $((x+w)) -gt 960 ] && w=$((960-x)); [ $((y+h)) -gt 640 ] && h=$((640-y))
convert /tmp/r8work/iso-$tag.png -crop ${w}x${h}+${x}+${y} +repage -resize 480x /tmp/r8work/ov-$tag.png
echo "$tag $view px=$px bbox=$box $name"
