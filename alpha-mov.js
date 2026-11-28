// QuickTime PNG+PCM movie writer. PNG samples preserve RGBA losslessly.
// All samples are independently decodable. Offsets are 32-bit, with explicit size guard.
const ascii=s=>Uint8Array.from(s,c=>c.charCodeAt(0));
const zero=n=>new Uint8Array(n);
const n16=n=>{const x=zero(2);new DataView(x.buffer).setUint16(0,n);return x;};
const n32=n=>{const x=zero(4);new DataView(x.buffer).setUint32(0,n);return x;};
const concat=(...a)=>{const out=zero(a.reduce((n,x)=>n+x.length,0));let p=0;for(const x of a){out.set(x,p);p+=x.length;}return out;};
const atom=(name,...a)=>concat(n32(8+a.reduce((n,x)=>n+x.length,0)),ascii(name),...a);
const full=(name,flags,...a)=>atom(name,n32(flags),...a);
const matrix=concat(n32(0x10000),n32(0),n32(0),n32(0),n32(0x10000),n32(0),n32(0),n32(0),n32(0x40000000));
const hdlr=(kind,name)=>full('hdlr',0,ascii('mhlr'),ascii(kind),zero(12),Uint8Array.of(name.length),ascii(name));
const dinf=()=>atom('dinf',full('dref',0,n32(1),full('url ',1)));
const mdhd=(rate,len)=>full('mdhd',0,zero(8),n32(rate),n32(len),n16(0),n16(0));
const tkhd=(id,len,w,h,audio)=>full('tkhd',7,zero(8),n32(id),n32(0),n32(len),zero(8),n16(0),n16(0),n16(audio?0x100:0),n16(0),matrix,n32(w*65536),n32(h*65536));
const tables=(entry,count,offset,sizes,fixedSize)=>atom('stbl',
 full('stsd',0,n32(1),entry),
 full('stts',0,n32(1),n32(count),n32(1)),
 full('stsc',0,n32(1),n32(1),n32(count),n32(1)),
 full('stsz',0,n32(fixedSize),n32(count),fixedSize?zero(0):concat(...sizes.map(n32))),
 full('stco',0,n32(1),n32(offset)));
const visual=(w,h)=>atom('png ',zero(6),n16(1),zero(16),n16(w),n16(h),n32(0x480000),n32(0x480000),n32(0),n16(1),concat(Uint8Array.of(3),ascii('PNG'),zero(28)),n16(32),n16(0xffff));
const sound=rate=>atom('sowt',zero(6),n16(1),zero(8),n16(1),n16(16),n16(0),n16(0),n32(rate*65536));
export function movieParts(frames,width,height,fps,samples,rate){
 if(!frames.length||!samples.length||rate>65535||!Number.isInteger(fps)||fps<1||width>65535||height>65535)throw Error('Geçersiz MOV parametreleri.');
 const sizes=frames.map(f=>f.size??f.length),videoBytes=sizes.reduce((a,b)=>a+b,0),audioBytes=samples.length*2;
 if(videoBytes+audioBytes>512*1024*1024)throw Error('Şeffaf MOV dosyası 512 MB sınırını aşıyor. Daha kısa bir metin veya düşük çözünürlük seç.');
 const ftyp=atom('ftyp',ascii('qt  '),n32(0),ascii('qt  '));
 const mdat=concat(n32(8+videoBytes+audioBytes),ascii('mdat'));
 const vOffset=ftyp.length+mdat.length,aOffset=vOffset+videoBytes,movieScale=60000;
 const vDuration=Math.ceil(frames.length/fps*movieScale),aDuration=Math.ceil(samples.length/rate*movieScale);
 const video=atom('trak',tkhd(1,vDuration,width,height,false),atom('mdia',mdhd(fps,frames.length),hdlr('vide','PNG video'),atom('minf',full('vmhd',1,zero(8)),dinf(),tables(visual(width,height),frames.length,vOffset,sizes,0))));
 const audio=atom('trak',tkhd(2,aDuration,0,0,true),atom('mdia',mdhd(rate,samples.length),hdlr('soun','PCM audio'),atom('minf',full('smhd',0,zero(4)),dinf(),tables(sound(rate),samples.length,aOffset,[],2))));
 const moov=atom('moov',full('mvhd',0,zero(8),n32(movieScale),n32(Math.max(vDuration,aDuration)),n32(0x10000),n16(0x100),zero(10),matrix,zero(24),n32(3)),video,audio);
 const pcm=zero(audioBytes),dv=new DataView(pcm.buffer);for(let i=0;i<samples.length;i++)dv.setInt16(i*2,samples[i],true);
 return [ftyp,mdat,...frames,pcm,moov];
}
export function makeAlphaMovie(frames,width,height,fps,samples,rate){return new Blob(movieParts(frames,width,height,fps,samples,rate),{type:'video/quicktime'});}
