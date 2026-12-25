i=0
for f in ../Mockups/Cover-Penumbra/*4K.mp4 ../Mockups/Screen-Turn/*Light*4K.mp4 ../Mockups/Screen-Ribbon/*v4-4K.mp4 ../Mockups/Geography-Terminal/*Settle*4K.mp4 ../v4/Behance/{01,03,04,05,06,10,12,14,16}*.mp4; do
echo "$i $f"
"$FF" -i "$f" 2>&1 |grep -E 'Duration|Stream'|cut -c1-145
"$FF" -loglevel error -y -ss 1.3 -i "$f" -vf 'scale=364:210:force_original_aspect_ratio=decrease,pad=364:210:(ow-iw)/2:(oh-ih)/2:color=gray' -frames:v 1 source/mov$i.jpg
i=$((i+1))
done
node -e "require('sharp')({create:{width:1092,height:1050,channels:3,background:'white'}}).composite(Array.from({length:14},(_,i)=>({input:'source/mov'+i+'.jpg',left:i%3*364,top:Math.floor(i/3)*210}))).toFile('source/movs.jpg')"
