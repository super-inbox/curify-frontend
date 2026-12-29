// Three-stop schematic. All coordinates are layout positions, not GPS.
const sharp = require('sharp'), {spawn}=require('node:child_process'), {once}=require('node:events');
const {title,stops}=require('./trip.json');
const fs=require('node:fs');
const ink='#152f3c', paper='#fff7df', red='#e1432c', mint='#a2e3cd';
const escape=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
if(stops.length!==3 || !title || title.length>18 || stops.some(s=>!s.name || !s.stay || s.name.length>10 || s.stay.length>12 || !Number.isInteger(s.nights)||s.nights<1||s.nights>9|| !/^[\w-]+\.jpg$/.test(s.art)))throw Error('Check title, three stops, nights and local JPEG names');
const text=(x,y,str,size,color=ink,weight=700,anchor='start')=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" font-family="Arial, sans-serif" font-size="'+size+'" font-weight="'+weight+'" text-anchor="'+anchor+'">'+escape(str)+'</text>';
const svg=(body,w=1080,h=1920)=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'">'+body+'</svg>');
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const night=stops.reduce((a,s)=>a+s.nights,0);
const starts=stops.map((s,i)=>1+stops.slice(0,i).reduce((a,b)=>a+b.nights,0));
function frame(t){
 const p=ease((t-3)/2)+ease((t-8)/2), i=Math.round(p);
 const s=stops[i],x=166+374*p,y=1330-120*Math.sin(p*Math.PI/2);
 let a='<rect width="1080" height="1920" fill="'+paper+'"/><rect width="1080" height="110" fill="'+ink+'"/>';
 a+=text(62,72,'CURIFY    /    RAIL JOURNAL',35,mint)+text(1016,72,night+' NIGHTS',35,paper,700,'end');
 a+=text(56,245,title,Math.min(112,1490/title.length));
 a+='<rect x="54" y="300" width="972" height="793" rx="28" fill="'+ink+'"/>';
 a+=text(100,396,'0'+(i+1)+'    /    DAY '+starts[i],40,mint);
 a+=text(96,518,s.name,Math.min(92,650/s.name.length),paper);
 a+=text(100,665,'STAY IN',34,mint)+text(100,730,s.stay,Math.min(56,510/s.stay.length),paper);
 a+=text(100,835,s.nights+(s.nights===1?' night':' nights'),46,paper,400);
 a+='<circle cx="211" cy="956" r="54" fill="'+red+'"/><path fill="'+paper+'" d="M80 1035L237 897L399 1035Z"/><path fill="'+ink+'" d="M159 966L209 954L232 971L255 950L309 960L237 897Z" opacity=".3"/>';
 a+='<path d="M166 1330 Q540 1090 914 1330" stroke="#dacda7" stroke-width="16" fill="none" stroke-dasharray="12 10"/>';
 const q=p/2;
 a+='<path d="M166 1330 Q'+(166+374*q)+' '+(1330-240*q)+' '+x+' '+(1330-480*q*(1-q))+'" fill="none" stroke="'+red+'" stroke-width="14"/>';
 stops.forEach((stop,k)=>{
  const cx=166+k*374,cy=k===1?1210:1330;
  a+='<circle cx="'+cx+'" cy="'+cy+'" r="29" fill="'+(k<=p?red:ink)+'"/>'+text(cx,cy+11,k+1,32,paper,700,'middle');
  a+=text(cx,1444,stop.name,Math.min(51,400/stop.name.length),ink,700,'middle')+text(cx,1500,stop.stay,Math.min(38,366/stop.stay.length),ink,400,'middle');
 });
 if(p!==Math.floor(p)){
  a+='<g transform="translate('+x+' '+(1330-480*q*(1-q)-45)+') rotate('+((p-1)*30)+')"><rect x="-68" y="-38" width="136" height="66" rx="22" fill="'+red+'"/><path d="M-45 -20h24v22h-24z M-8 -20h24v22H-8z M29 -20h20v22H29z" fill="white"/><circle cx="-39" cy="32" r="10"/><circle cx="39" cy="32" r="10"/></g>';
 }
 a+='<path d="M60 1580H1020" stroke="'+ink+'" stroke-width="3" stroke-dasharray="9 12"/>';
 a+=text(60,1672,'CHECK OUT    /    DAY '+(night+1),40)+text(60,1740,'Sample itinerary · schematic route',36,ink,400);
 a+='<rect y="1830" width="'+Math.round(1080*t/15)+'" height="12" fill="'+red+'"/>';
 return {a,i};
}
async function run(){
 const art=await Promise.all(stops.map(s=>sharp('assets/'+s.art).resize(490,684,{fit:'contain',background:paper}).png().toBuffer()));
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','24','-i','-','-an','-vcodec','libx264','-threads','3','-preset','fast','-pix_fmt','yuv420p','-crf','17','-movflags','+faststart','route.mp4'],{stdio:['pipe','inherit','inherit']});
 const done=once(ff,'close');
 for(let f=0;f<360;f++){
  const {a,i}=frame(f/24);
  const buf=await sharp(svg(a)).composite([{input:art[i],left:493,top:353}]).png({compressionLevel:1}).toBuffer();
  if([0,96,216,359].includes(f))await sharp(buf).resize(540).jpeg({quality:92}).toFile('still'+f+'.jpg');
  if(!ff.stdin.write(buf))await once(ff.stdin,'drain');
 }
 ff.stdin.end(); if((await done)[0])throw Error('FFmpeg failed');
}
run().catch(e=>{console.error(e);process.exit(1)});
