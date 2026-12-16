#!/bin/bash
# best.sh <prefix> : for each node in list, try views, keep best overlay, crop tight
prefix="$1"; shift
mkdir -p best
: > best/$prefix.txt
views="34f side 34r top rearclose frontclose hatch cabinside low backlow frontlow hood tail"
i=0
while IFS= read -r name; do
  [ -z "$name" ] && continue
  i=$((i+1))
  best=0; bv=""; bbox=""
  for v in $views; do
    out=$(node /tmp/r8work/render.mjs $v /tmp/r8work/iso-tmp-$prefix.png --only "$name" --overlay 2>/dev/null | grep '^HL')
    px=$(echo "$out" | sed -E 's/.*pixels=([0-9]+).*/\1/')
    bx=$(echo "$out" | sed -E 's/.*bbox=([0-9-]+,[0-9-]+,[0-9-]+,[0-9-]+).*/\1/')
    if [ -n "$px" ] && [ "$px" -gt "$best" ]; then best=$px; bv=$v; bbox=$bx; fi
  done
  id=$(printf "%02d" $i)
  if [ "$best" -gt 0 ]; then
    IFS=, read x1 y1 x2 y2 <<< "$bbox"
    cx=$(( (x1+x2)/2 )); cy=$(( (y1+y2)/2 )); bw=$((x2-x1)); bh=$((y2-y1))
    w=$(( bw+90 > 400 ? bw+90 : 400 )); h=$(( bh+80 > 280 ? bh+80 : 280 ))
    x=$(( cx - w/2 )); y=$(( cy - h/2 ))
    [ $x -lt 0 ] && x=0; [ $y -lt 0 ] && y=0
    [ $((x+w)) -gt 960 ] && x=$((960-w)); [ $((y+h)) -gt 640 ] && y=$((640-h))
    [ $x -lt 0 ] && x=0; [ $y -lt 0 ] && y=0
    [ $((x+w)) -gt 960 ] && w=$((960-x)); [ $((y+h)) -gt 640 ] && h=$((640-y))
    convert /tmp/r8work/iso-tmp-$prefix.png -crop ${w}x${h}+${x}+${y} +repage -resize 420x /tmp/r8work/best/$prefix-$id.png
    echo "$id $bv px=$best $name" >> best/$prefix.txt
  else
    echo "$id NONE $name" >> best/$prefix.txt
  fi
done
