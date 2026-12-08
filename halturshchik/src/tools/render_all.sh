set -e
cd /home/claude/reel07b; rm -rf seg; mkdir -p seg
N=$(grep -c "SHOTS.push" web/shots.js); W=${WORKERS:-4}
for ((w=0; w<W; w++)); do ids=""; for ((i=w;i<N;i+=W)); do ids="${ids:+$ids,}$i"; done; node tools/render.js segments "$ids" > seg/log$w.txt 2>&1 & done
wait
ls seg/shot_??.mp4 | wc -l
for f in seg/shot_??.mp4; do echo "file '$PWD/$f'"; done > seg/list.txt
ffmpeg -v error -y -f concat -safe 0 -i seg/list.txt -c copy silent_raw.mp4
echo done
