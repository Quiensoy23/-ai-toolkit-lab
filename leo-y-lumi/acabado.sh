#!/usr/bin/env bash
# Acabado: volumen al estándar de YouTube (-14 LUFS), versión ligera para la web y miniatura.
# uso: bash acabado.sh ep1 10.4   (episodio, segundo para la miniatura)
set -e
cd "$(dirname "$0")"
ep=$1; ts=${2:-5}
mkdir -p final web
ffmpeg -y -loglevel error -i "$ep.mp4" -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 192k -movflags +faststart "final/$ep.mp4"
ffmpeg -y -loglevel error -i "final/$ep.mp4" -vf scale=720:1280 -c:v libx264 -preset medium -crf 27 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart "web/$ep.mp4"
ffmpeg -y -loglevel error -ss "$ts" -i "final/$ep.mp4" -frames:v 1 -q:v 3 "final/$ep-miniatura.jpg"
ffmpeg -y -loglevel error -ss "$ts" -i "final/$ep.mp4" -frames:v 1 -vf scale=540:-1 -q:v 4 "web/$ep.jpg"
rm "$ep.mp4"
ls -la "final/$ep.mp4" "web/$ep.mp4" | awk '{print $5, $9}'
