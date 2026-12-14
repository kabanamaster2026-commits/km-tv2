const ADDON="https://tvs-de-portugal.fly.dev/tv/rtp.rtp1,rtp.rtp2,sic.sic,tvi.tvi,rtp.rtp3,sic.sicnoticias,tvi.cnn,pt.euronews,rtp.rtpmemoria,tvi.tvi_ficcao,tvi.tvi_direct,tvi.vmais,sic.sicreplay,sic.sicaltadefinicao,rtp.rtpinternacional,tvi.tvi_internacional,rtp.rtpafrica,pt.canal11,pt.portocanal/manifest.json";
const ADDON_BASE=ADDON.replace(/\/manifest\.json(?:\?.*)?$/,"");
const LOGO="https://raw.githubusercontent.com/LITUATUI/M3UPT/main/logos/";
const CHANNELS=[
{id:"rtp.rtp1",name:"RTP 1",logo:LOGO+"RTP1.pt.png",epg:"RTP1.pt"},
{id:"rtp.rtp2",name:"RTP 2",logo:LOGO+"RTP2.pt.png",epg:"RTP2.pt"},
{id:"sic.sic",name:"SIC",logo:LOGO+"SIC.pt.png",epg:"SIC.pt"},
{id:"tvi.tvi",name:"TVI",logo:LOGO+"TVI.pt.png",epg:"TVI.pt"},
{id:"rtp.rtp3",name:"RTP 3",logo:LOGO+"RTPNoticias.pt.png",epg:"RTPNoticias.pt"},
{id:"sic.sicnoticias",name:"SIC Notícias",logo:LOGO+"SICNoticias.pt.png",epg:"SICNoticias.pt"},
{id:"tvi.cnn",name:"CNN Portugal",logo:LOGO+"CNNPortugal.pt.png",epg:"CNNPortugal.pt",featured:true},
{id:"pt.euronews",name:"Euronews",logo:LOGO+"EuronewsPortuguese.fr.png",epg:"EuronewsPortuguese.fr"},
{id:"rtp.rtpmemoria",name:"RTP Memória",logo:LOGO+"RTPMemoria.pt.png",epg:"RTPMemoria.pt"},
{id:"tvi.tvi_ficcao",name:"TVI Ficção",logo:LOGO+"TVIFiccao.pt.png",epg:"TVIFiccao.pt"},
{id:"tvi.tvi_direct",name:"TVI Reality",logo:LOGO+"TVIReality.pt.png",epg:"TVIReality.pt"},
{id:"tvi.vmais",name:"V+",logo:LOGO+"VPlusTVI.pt.png",epg:"VPlusTVI.pt"},
{id:"sic.sicreplay",name:"SIC Replay",logo:LOGO+"SICReplay.pt.png",epg:"SICReplay.pt"},
{id:"sic.sicaltadefinicao",name:"SIC Alta Definição",logo:LOGO+"SICAltaDefinicao.pt.png",epg:"SICAltaDefinicao.pt"},
{id:"rtp.rtpinternacional",name:"RTP Internacional",logo:LOGO+"RTPMundo.pt.png",epg:"RTPMundo.pt"},
{id:"tvi.tvi_internacional",name:"TVI Internacional",logo:LOGO+"TVIInternacional.pt.png",epg:"TVIInternacional.pt"},
{id:"rtp.rtpafrica",name:"RTP África",logo:LOGO+"RTPAfrica.pt.png",epg:"RTPAfrica.pt"},
{id:"pt.canal11",name:"Canal 11",logo:LOGO+"Canal11.pt.png",epg:"Canal11.pt"},
{id:"pt.portocanal",name:"Porto Canal",logo:LOGO+"PortoCanal.pt.png",epg:"PortoCanal.pt"}
];
const $=id=>document.getElementById(id);let selected=CHANNELS.find(c=>c.featured),hls=null,heroHls=null,requestNo=0,epgData=new Map(),addonType="tv",addonReady=null;
async function getJSON(url){const r=await fetch(url,{method:"GET",mode:"cors",cache:"no-store",headers:{Accept:"application/json"}});if(!r.ok)throw Error("HTTP "+r.status+" — "+url);const type=r.headers.get("content-type")||"";if(!type.includes("json")){const body=await r.text();throw Error("Resposta não JSON ("+type+"): "+body.slice(0,120))}return r.json()}
function renderChannels(){const root=$("channels");root.innerHTML="";CHANNELS.forEach((c,i)=>{const b=document.createElement("button");b.className="channel-card"+(c===selected?" selected":"");b.type="button";b.dataset.id=c.id;b.setAttribute("aria-label","Ver "+c.name);const art=document.createElement("div");art.className="channel-logo";const img=document.createElement("img");img.src=c.logo;img.alt=c.name;img.loading="lazy";img.onerror=()=>{img.style.display="none";art.classList.add("logo-missing")};art.append(img);const meta=document.createElement("div");meta.className="card-meta";const name=document.createElement("span");name.className="card-name";name.textContent=c.name;const status=document.createElement("span");status.className="card-status";status.innerHTML="<i></i> EM DIRETO";meta.append(name,status);b.append(art,meta);b.onclick=()=>play(c);root.append(b)})}
function selectChannel(c,autoplay=false){selected=c;try{localStorage.setItem("km-tv-last-channel",c.id)}catch(e){}document.querySelectorAll(".channel-card").forEach(x=>x.classList.toggle("selected",x.dataset.id===c.id));$("heroTitle").textContent=c.name;$("heroLogo").src=c.logo;$("heroLogo").alt=c.name;$("featureMark").src=c.logo;$("featureMark").alt=c.name;$("heroDescription").textContent="A acompanhar "+c.name+".";const feature=$("feature");feature.classList.remove("channel-changing");void feature.offsetWidth;feature.classList.add("channel-changing");updateHeroGuide();if(autoplay)play(c)}
function updateHeroGuide(){const g=epgData.get(selected?.epg);$("heroNow").textContent=g?.current?.title||"Programação em direto";$("heroNext").textContent=g?.next?"A seguir · "+new Date(g.next.start).toLocaleTimeString("pt-PT",{hour:"2-digit",minute:"2-digit"})+" · "+g.next.title:"Guia de programação";$("heroProgress").style.width=g?.current?Math.max(0,Math.min(100,(Date.now()-g.current.start)/(g.current.stop-g.current.start)*100))+"%":"0%"}
async function checkAddon(){try{const manifest=await getJSON(ADDON);const resources=(manifest.resources||[]).map(r=>typeof r==="string"?r:r.name);if(!resources.includes("stream"))throw Error("O manifesto não anuncia emissões.");addonType=(manifest.types||[]).includes("tv")?"tv":(manifest.types||[])[0]||"tv";const catalogInfo=(manifest.catalogs||[]).find(x=>x.type===addonType);if(!catalogInfo)throw Error("O addon não publicou catálogo de canais.");const catalog=await getJSON(ADDON_BASE+"/catalog/"+encodeURIComponent(addonType)+"/"+encodeURIComponent(catalogInfo.id)+".json");const metas=catalog.metas||[];const aliases={"RTP 1":["RTP1"],"RTP 2":["RTP2"],"RTP 3":["RTP Notícias"],"Euronews":["Euronews PT"],"Canal 11":["Canal 11 Internacional"]};const norm=v=>(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");let mapped=0;for(const channel of CHANNELS){const names=[channel.name,...(aliases[channel.name]||[])].map(norm);const meta=metas.find(m=>names.includes(norm(m.name)));if(meta){channel.streamId=meta.id;mapped++}}if(mapped!==CHANNELS.length){const missing=CHANNELS.filter(x=>!x.streamId).map(x=>x.name);throw Error("O catálogo só associou "+mapped+"/"+CHANNELS.length+" canais: "+missing.join(", "))}$("connection").textContent="ADDON LIGADO · "+mapped+" CANAIS";$("count").textContent=mapped+" CANAIS";return true}catch(e){console.error("Addon:",e);$("connection").textContent="ADDON INDISPONÍVEL · "+e.message;return false}}
async function streamFor(c){const ready=await addonReady;if(!ready)throw Error("Não foi possível contactar o addon. Confirma a ligação ao serviço e tenta novamente.");if(!c.streamId)throw Error("O canal não foi encontrado no catálogo do addon.");const endpoint=ADDON_BASE+"/stream/"+encodeURIComponent(addonType)+"/"+encodeURIComponent(c.streamId)+".json";const data=await getJSON(endpoint);const streams=(data.streams||[]).filter(s=>typeof s.url==="string"&&/^https?:\/\//i.test(s.url));if(!streams.length)throw Error("O addon não devolveu uma emissão ativa para "+c.name+".");const playable=streams.filter(s=>s.type==="hls"||/\.m3u8(?:$|[?#])/i.test(s.url));const mp4=streams.filter(s=>s.type==="mp4"||/\.mp4(?:$|[?#])/i.test(s.url));return playable[0]||mp4[0]||streams[0]}
async function play(c){selected=c;selectChannel(c,false);try{localStorage.setItem("km-tv-last-channel",c.id)}catch(e){}const fv=$("featureVideo");if(fv)fv.pause();if(heroHls){heroHls.destroy();heroHls=null}if(window.KMTVNative&&typeof window.KMTVNative.stopPreview==="function")window.KMTVNative.stopPreview();const req=++requestNo;$("player").hidden=false;$("playingTitle").textContent=c.name;$("playerLogo").src=c.logo;$("playerLogo").alt=c.name;$("message").hidden=false;$("message").innerHTML="<i></i><b>A pedir emissão ao addon…</b><span></span>";$("message").querySelector("span").textContent=c.name;$("playStatus").textContent="A ligar ao canal";const v=$("video");v.pause();v.removeAttribute("src");v.load();if(hls){hls.destroy();hls=null}try{const stream=await streamFor(c);if(req!==requestNo)return;if(window.KMTVNative&&typeof window.KMTVNative.play==="function"){window.KMTVNative.play(stream.url,c.name);$("message").hidden=true;$("playStatus").textContent="A reproduzir · "+c.name;return}const isHls=stream.type==="hls"||/\.m3u8(?:$|[?#])/i.test(stream.url);if(isHls&&window.Hls&&Hls.isSupported()){hls=new Hls({enableWorker:true,lowLatencyMode:true,backBufferLength:30});hls.on(Hls.Events.ERROR,(_,d)=>{if(req===requestNo&&d.fatal)playerError("Falha na emissão HLS: "+(d.details||d.type||"erro de rede/descodificação")+".")});hls.on(Hls.Events.MANIFEST_PARSED,()=>{if(req!==requestNo)return;$("message").hidden=true;v.play().then(()=>$("playStatus").textContent="A reproduzir · "+c.name).catch(()=>$("playStatus").textContent="Carrega em play para iniciar")});hls.loadSource(stream.url);hls.attachMedia(v);$("message").querySelector("b").textContent="A carregar emissão…"}else if(isHls&&v.canPlayType("application/vnd.apple.mpegurl")){v.src=stream.url;$("message").hidden=true;v.play().then(()=>$("playStatus").textContent="A reproduzir · "+c.name).catch(()=>$("playStatus").textContent="Carrega em play para iniciar")}else if(/\.mp4(?:$|[?#])/i.test(stream.url)||stream.type==="mp4"){v.src=stream.url;$("message").hidden=true;v.play().then(()=>$("playStatus").textContent="A reproduzir · "+c.name).catch(()=>$("playStatus").textContent="Carrega em play para iniciar")}else throw Error("O addon devolveu um formato que este leitor não suporta: "+(stream.type||"desconhecido")+".")}catch(e){if(req===requestNo)playerError(e.message)}}
function playerError(msg){$("message").querySelector("i").style.display="none";$("message").hidden=false;$("message").innerHTML="<b>Não foi possível iniciar este canal</b><span></span>";$("message").querySelector("span").textContent=msg;$("playStatus").textContent="Erro de reprodução";console.error("KM TV playback:",selected?.name,msg)}
function closePlayer(){requestNo++;const native=window.KMTVNative&&typeof window.KMTVNative.close==="function";if(native)window.KMTVNative.close();const v=$("video");v.pause();v.removeAttribute("src");v.load();if(hls){hls.destroy();hls=null}$("player").hidden=true;if(!native&&selected)previewFeatured(selected)}window.KMTVNativeClosed=()=>{$("player").hidden=true;$("playStatus").textContent="Em direto";if(selected)previewFeatured(selected)};window.KMTVNativeError=msg=>{$("player").hidden=false;playerError("Leitor Android: "+msg)};
$("watchFeatured").onclick=()=>play(selected||CHANNELS.find(c=>c.featured));document.querySelector(".feature").addEventListener("click",e=>{if(!e.target.closest("button"))play(selected||CHANNELS.find(c=>c.featured))});$("back").onclick=closePlayer;$("retry").onclick=()=>selected&&play(selected);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("player").hidden){closePlayer();return}if(!$("player").hidden)return;if(e.key==="ArrowRight"||e.key==="ArrowLeft"){const cards=[...document.querySelectorAll(".channel-card")],i=cards.indexOf(document.activeElement);if(i>=0){e.preventDefault();cards[Math.max(0,Math.min(cards.length-1,i+(e.key==="ArrowRight"?1:-1)))].focus()}}if(e.key==="Enter"&&document.activeElement.classList.contains("channel-card"))document.activeElement.click()});
function xmltvDate(v){const m=(v||"").match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\s*([+-]\d{4}|Z)?/);if(!m)return NaN;const z=m[7]||"+0000";return Date.parse(m[1]+"-"+m[2]+"-"+m[3]+"T"+m[4]+":"+m[5]+":"+m[6]+(z==="Z"?"Z":z.slice(0,3)+":"+z.slice(3)))}
async function loadEPG(){
 const status=$("epgStatus"),root=$("epg");
 const sources=["https://m3upt.com/epg","https://raw.githubusercontent.com/LITUATUI/M3UPT/main/EPG/epg-m3upt.xml.gz"];
 try{
  status.textContent="A sincronizar programação M3UPT…";
  let doc=null,used="",lastError=null;
  for(const url of sources){
   try{
    const r=await fetch(url,{cache:"no-cache"});if(!r.ok)throw Error("HTTP "+r.status);
    const bytes=await r.arrayBuffer();let stream=new Blob([bytes]).stream();
    if(bytes[0]===31&&bytes[1]===139){if(!("DecompressionStream"in window))throw Error("GZIP não suportado");stream=stream.pipeThrough(new DecompressionStream("gzip"))}
    const xml=await new Response(stream).text();if(!xml.includes("<tv"))throw Error("Resposta não XMLTV");
    const parsed=new DOMParser().parseFromString(xml,"application/xml");if(parsed.querySelector("parsererror"))throw Error("XMLTV inválido");
    doc=parsed;used=url;break;
   }catch(e){lastError=e;console.warn("EPG source:",url,e.message)}
  }
  if(!doc)throw lastError||Error("Sem fonte EPG disponível");
  const norm=v=>(v||"").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
  const aliases={"RTP 1":["RTP1","RTP 1 HD"],"RTP 2":["RTP2","RTP 2 HD"],"RTP 3":["RTP Notícias","RTP3"],"SIC Notícias":["SIC Noticias"],"CNN Portugal":["CNN Portugal HD","CNN PT"],"Euronews":["Euronews PT","Euronews Portuguese"],"TVI Ficção":["TVI Ficcao"],"TVI Reality":["TVI Direct","TVI Reality"],"V+":["V+ TVI","VPlusTVI"],"RTP Internacional":["RTP Mundo"],"Canal 11":["Canal 11 HD"]};
  const channelKeys=new Map();
  for(const c of CHANNELS)[c.epg,c.name,c.id,c.id.split(".").pop(),...(aliases[c.name]||[])].forEach(v=>{const k=norm(v);if(k)channelKeys.set(k,c.epg)});
  const xmlChannels=new Map();
  doc.querySelectorAll("channel").forEach(ch=>{const id=ch.getAttribute("id")||"",names=[...ch.querySelectorAll("display-name")].map(x=>x.textContent.trim());let target=channelKeys.get(norm(id));if(!target)for(const name of names){target=channelKeys.get(norm(name));if(target)break}if(target)xmlChannels.set(id,target)});
  const programmes=[...doc.querySelectorAll("programme")].map(p=>({id:xmlChannels.get(p.getAttribute("channel"))||null,start:xmltvDate(p.getAttribute("start")),stop:xmltvDate(p.getAttribute("stop")),title:p.querySelector("title")?.textContent?.trim()||"Sem título"})).filter(p=>p.id&&Number.isFinite(p.start)&&Number.isFinite(p.stop));
  const now=Date.now();epgData.clear();
  for(const c of CHANNELS){const list=programmes.filter(p=>p.id===c.epg&&p.stop>now).sort((x,y)=>x.start-y.start);epgData.set(c.epg,{current:list.find(p=>p.start<=now&&p.stop>now),next:list.find(p=>p.start>now)})}
  renderEPG();updateHeroGuide();
  const matched=CHANNELS.filter(c=>{const g=epgData.get(c.epg);return g?.current||g?.next}).length;
  status.textContent="EPG M3UPT sincronizado · "+matched+"/"+CHANNELS.length+" canais · Atualizado";
  try{localStorage.setItem("km-tv-epg-source",used)}catch(e){}
 }catch(e){console.warn("EPG:",e);status.textContent="Guia indisponível: "+e.message;root.innerHTML='<div class="guide-empty">A programação não está disponível. A emissão continua acessível.</div>'}
}
function renderEPG(){const root=$("epg");root.innerHTML="";let n=0;for(const c of CHANNELS){const g=epgData.get(c.epg);if(!g?.current&&!g?.next)continue;n++;const card=document.createElement("article");card.className="guide-card";const head=document.createElement("div");head.className="guide-head";const img=document.createElement("img");img.src=c.logo;img.alt="";const name=document.createElement("b");name.textContent=c.name;head.append(img,name);const title=document.createElement("div");title.className="guide-now";title.textContent=g.current?.title||"Sem programa neste momento";card.append(head,title);if(g.current){const time=document.createElement("div");time.className="guide-time";time.textContent=new Date(g.current.start).toLocaleTimeString("pt-PT",{hour:"2-digit",minute:"2-digit"})+" — "+new Date(g.current.stop).toLocaleTimeString("pt-PT",{hour:"2-digit",minute:"2-digit"});const bar=document.createElement("div");bar.className="guide-progress";const fill=document.createElement("i");fill.style.width=Math.max(0,Math.min(100,(Date.now()-g.current.start)/(g.current.stop-g.current.start)*100))+"%";bar.append(fill);card.append(time,bar)}if(g.next){const next=document.createElement("div");next.className="guide-next";next.innerHTML="<b>A SEGUIR · "+new Date(g.next.start).toLocaleTimeString("pt-PT",{hour:"2-digit",minute:"2-digit"})+"</b> · "+g.next.title;card.append(next)}card.onclick=()=>play(c);root.append(card)}if(!n)root.innerHTML='<div class="guide-empty">Sem correspondências de programação para estes canais.</div>';statusText(n)}
function statusText(n){$("epgStatus").textContent=n+" de "+CHANNELS.length+" canais com programação associada"}
function tick(){$("clock").textContent=new Intl.DateTimeFormat("pt-PT",{hour:"2-digit",minute:"2-digit"}).format(new Date());$("epgDate").textContent=new Intl.DateTimeFormat("pt-PT",{weekday:"long",day:"numeric",month:"long"}).format(new Date())}
let previewRequest=0;
async function previewFeatured(c){
 const v=$("featureVideo"),art=$(".feature-art");if(!v||!c||$("player")&&!$("player").hidden)return;
 const req=++previewRequest;
 try{
  const stream=await streamFor(c);if(req!==previewRequest||selected!==c)return;
  const isHls=stream.type==="hls"||/\\.m3u8(?:$|[?#])/i.test(stream.url);
  if(window.KMTVNative&&typeof window.KMTVNative.preview==="function"&&art){
   const rect=art.getBoundingClientRect(),dpr=window.devicePixelRatio||1;
   window.KMTVNative.preview(stream.url,rect.left*dpr,rect.top*dpr,rect.width*dpr,rect.height*dpr);
   v.pause();v.removeAttribute("src");v.load();return;
  }
  v.muted=true;v.autoplay=true;v.playsInline=true;
  if(heroHls){heroHls.destroy();heroHls=null}
  v.pause();v.removeAttribute("src");v.load();
  if(isHls&&window.Hls&&Hls.isSupported()){
   heroHls=new Hls({enableWorker:true,lowLatencyMode:true,backBufferLength:15,manifestLoadingTimeOut:20000,levelLoadingTimeOut:20000});
   heroHls.on(Hls.Events.MANIFEST_PARSED,()=>{if(req===previewRequest)v.play().catch(()=>{})});
   heroHls.on(Hls.Events.ERROR,(_,d)=>{if(req===previewRequest&&d.fatal)console.warn("Pré-visualização do destaque:",d.details)});
   heroHls.loadSource(stream.url);heroHls.attachMedia(v);
  }else{v.src=stream.url;v.play().catch(()=>{})}
 }catch(e){console.warn("Pré-visualização do destaque indisponível:",e.message)}
}
window.addEventListener("resize",()=>{if(selected&&$("player").hidden){clearTimeout(window.kmTvPreviewResize);window.kmTvPreviewResize=setTimeout(()=>previewFeatured(selected),220)}});
let startupChannel=CHANNELS.find(c=>c.featured);try{const last=localStorage.getItem("km-tv-last-channel");startupChannel=CHANNELS.find(c=>c.id===last)||startupChannel}catch(e){}renderChannels();selectChannel(startupChannel,false);tick();setInterval(tick,30000);addonReady=checkAddon();addonReady.then(ok=>{if(ok)previewFeatured(startupChannel)});loadEPG();setInterval(()=>loadEPG(),6*60*60*1000);if("serviceWorker"in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("./sw.js").catch(console.warn);
