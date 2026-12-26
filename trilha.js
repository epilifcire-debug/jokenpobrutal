// Trilha do Jokenpô Brutal, composta por código (sem arquivo e sem direito autoral de terceiros).
// Duas camadas do mesmo tamanho: "base" toca sempre e "luta" (bateria e riff) entra por cima na hora do confronto.
const BPM=116,PASSO=30/BPM,COMPASSOS=16,TAXA=32000,hz=m=>440*2**((m-69)/12);
// ré menor em 4 frases de 4 compassos; cada letra é um acorde [baixo, quinta, notas do acorde]
const AC={d:[38,45,[57,62,65]],g:[43,38,[58,62,67]],A:[45,40,[57,61,64]],b:[46,41,[58,62,65]],C:[48,43,[60,64,67]],E:[40,47,[56,59,64]]};
const HARMONIA='ddgA'+'bCdA'+'ddgA'+'gdEA';
// melodia em colcheias, 8 por compasso; 0 = silêncio
const MELODIA=[[74,0,77,76,74,0,69,0],[74,77,81,0,80,81,0,0],[82,81,79,0,74,0,79,0],[77,76,73,0,69,0,0,0],
  [74,0,0,77,82,0,0,0],[76,0,0,79,84,0,0,0],[81,80,81,77,74,0,0,0],[76,0,73,0,69,0,73,0],
  [74,0,77,76,74,0,69,0],[74,77,81,0,80,81,0,86],[74,79,82,0,81,79,0,0],[76,77,76,73,69,0,0,0],
  [70,0,74,0,79,0,77,0],[81,0,77,0,74,0,0,0],[80,0,71,0,76,0,74,0],[73,76,81,0,0,0,0,0]];
async function camada(desenha){
  const n=Math.round(COMPASSOS*8*PASSO*TAXA),of=new OfflineAudioContext(1,n+TAXA,TAXA),chiado=of.createBuffer(1,TAXA,TAXA),d=chiado.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const env=(t,dur,v)=>{const g=of.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+dur);g.connect(of.destination);return g};
  const nota=(t,f,dur,v,tipo='triangle',f1=f,corte=0)=>{const o=of.createOscillator();o.type=tipo;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);let s=o;if(corte){const q=of.createBiquadFilter();q.type='lowpass';q.frequency.value=corte;o.connect(q);s=q}s.connect(env(t,dur,v));o.start(t);o.stop(t+dur)};
  const ruido=(t,dur,v,tipo,f)=>{const s=of.createBufferSource(),q=of.createBiquadFilter();s.buffer=chiado;q.type=tipo;q.frequency.value=f;s.connect(q).connect(env(t,dur,v));s.start(t,Math.random()*.5);s.stop(t+dur)};
  for(let c=0;c<COMPASSOS;c++)for(let p=0;p<8;p++)desenha({c,p,t:(c*8+p)*PASSO,ac:AC[HARMONIA[c]],nota,ruido});
  // o rabo da última nota volta para o começo: o loop não tem emenda
  const som=(await of.startRendering()).getChannelData(0),b=of.createBuffer(1,n,TAXA),x=b.getChannelData(0);
  x.set(som.subarray(0,n));for(let i=n;i<som.length;i++)x[i-n]+=som[i];
  return b}
const base=({c,p,t,ac,nota,ruido})=>{
  if(p===0||p===4)nota(t,hz(p?ac[1]:ac[0]),.3,.34,'triangle',hz(p?ac[1]:ac[0])*.99);
  if(p===7&&c%4===3)nota(t,hz(ac[0]+1),.16,.26); // passagem cromática para a próxima frase
  if(p===2||p===6)for(const m of ac[2])nota(t,hz(m),.11,.075,'square',hz(m),1800);
  if(p%2)ruido(t,.04,.05,'highpass',6500);
  const m=MELODIA[c][p];if(m){nota(t,hz(m),.24,.13,'triangle');nota(t,hz(m),.2,.035,'square',hz(m),2400)}};
const luta=({c,p,t,ac,nota,ruido})=>{
  const vira=c%8===7&&p>=4;
  if(p===0||p===3||p===4)nota(t,150,.2,.55,'sine',42);
  if((p===2||p===6)&&!vira){ruido(t,.15,.3,'bandpass',1900);nota(t,210,.09,.2,'triangle',120)}
  if(vira)nota(t,260-(p-4)*45,.2,.42,'sine',(260-(p-4)*45)*.5);
  ruido(t,p===7?.12:.035,.07,'highpass',7500);
  if(p!==2&&p!==6)nota(t,hz(ac[0]),.14,.17,'sawtooth',hz(ac[0]),900)};
export const compor=async()=>({base:await camada(base),luta:await camada(luta)});
