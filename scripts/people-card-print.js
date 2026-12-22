// Print a 5:7 People card with the club's actual transparent mark.
async function printPeopleCard(stock,clubMark,face){
 const canvas=document.createElement('canvas');
 canvas.width=850;canvas.height=1190;
 const g=canvas.getContext('2d');
 async function load(src){const img=new Image();img.src=src;await img.decode();return img}
 const [sheet,logo]=await Promise.all([load(stock),load(clubMark)]);
 g.imageSmoothingQuality='high';
 g.drawImage(sheet,0,0,850,1190);
 g.scale(850/1060,1190/1484);
 const back=face==='Back';
 const gold=face==='Refractor'?'#dceafa':'#e2af53';
 g.fillStyle=face==='Black'?'#11100e':'#0c2037';
 if(back){g.fillRect(100,106,190,184)}
 else{
  g.beginPath();g.moveTo(90,1222);g.lineTo(126,1186);g.lineTo(240,1186);g.lineTo(264,1210);g.lineTo(231,1350);g.lineTo(189,1389);g.lineTo(87,1389);g.closePath();g.fill();
  g.strokeStyle=gold;g.lineWidth=3;g.stroke();
 }
 const width=back?181:142,height=width*logo.height/logo.width;
 g.save();
 if(!back){g.translate(168,1284);g.transform(1,0,-.105,1,0,0)}
 else g.translate(195,200);
 g.shadowColor='#0008';g.shadowBlur=2;g.shadowOffsetY=2;
 g.drawImage(logo,-width/2,-height/2,width,height);
 g.restore();
 return canvas.toDataURL('image/webp',.94);
}
