cd work/naval
magick naval.png -crop 642x882+474+78 +repage rear.png
magick -size 1210x1170 xc:'#faf9f4' paper.png -geometry +14+110 -composite rear.png -geometry +543+167 -composite -font '/System/Library/Fonts/Supplemental/Georgia.ttf' -pointsize 42 -fill '#182f44' -annotate +48+64 'Naval greatcoat    /    Diagram 51' -font '/System/Library/Fonts/Supplemental/Arial.ttf' -pointsize 24 -annotate +50+112 'Back pattern   ·   one half' -annotate +545+112 'Rear fitting' -pointsize 21 -fill '#00685f' -annotate +51+1140 'Shaded area    /    centre-back box pleat' -fill '#182f44' -annotate +544+1092 'The belt holds the small pleats at 37.' proof.png
magick proof.png -resize 780x preview.jpg
