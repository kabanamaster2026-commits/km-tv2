const ADDON="https://tvs-de-portugal.fly.dev/tv/rtp.rtp1,sic.sic,tvi.tvi,rtp.rtp3,sic.sicnoticias,tvi.cnn,pt.euronews,rtp.rtpmemoria,tvi.tvi_ficcao,tvi.tvi_direct,tvi.vmais,sic.sicreplay,sic.sicaltadefinicao,rtp.rtpinternacional,tvi.tvi_internacional,rtp.rtpafrica,pt.canal11,pt.portocanal/manifest.json";
const ADDON_BASE=ADDON.replace(/\/manifest\.json(?:\?.*)?$/,"");
const LOGO="https://raw.githubusercontent.com/LITUATUI/M3UPT/main/logos/";
const CHANNELS=[
{id:"rtp.rtp1",name:"RTP 1",logo:LOGO+"RTP1.pt.png",epg:"RTP1.pt"},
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

const SPORTS_CHANNELS=[
{id:"sports.dazn1",name:"DAZN 1",logo:"https://michaz1988.github.io/logos/dazn1.png",epg:"DAZN1",source:"Kodi VAVOO",pluginUri:"plugin://plugin.video.vavooto/?name=DAZN+1"},
{id:"sports.dazn2",name:"DAZN 2",logo:"https://michaz1988.github.io/logos/dazn2.png",epg:"DAZN2",source:"Kodi VAVOO",pluginUri:"plugin://plugin.video.vavooto/?name=DAZN+2"},
{id:"sports.eurosport1",name:"Eurosport 1",logo:"https://michaz1988.github.io/logos/eurosport1.png",epg:"Eurosport1",source:"Kodi Joyn",pluginUri:"plugin://plugin.video.joyn/?mode=play_video&video_id=eurosport1-de&stream_type=LIVE"},
{id:"sports.eurosport2",name:"Eurosport 2",logo:"https://michaz1988.github.io/logos/eurosport2.png",epg:"Eurosport2",source:"Kodi VAVOO",pluginUri:"plugin://plugin.video.vavooto/?name=EUROSPORT+2"},
{id:"sports.sport1",name:"Sport 1",logo:"https://michaz1988.github.io/logos/sport1.png",epg:"Sport1",source:"Kodi Joyn",pluginUri:"plugin://plugin.video.joyn/?mode=play_video&video_id=sport1-de&stream_type=LIVE"},
{id:"sports.sportdigital",name:"Sportdigital",logo:"https://michaz1988.github.io/logos/sportdigital.png",epg:"Sportdigital",source:"Kodi VAVOO",pluginUri:"plugin://plugin.video.vavooto/?name=SPORT+DIGITAL"},
{id:"sports.orfsport",name:"ORF Sport+",logo:"https://michaz1988.github.io/logos/orfsportplus.png",epg:"ORFSportPlus",source:"Kodi Joyn",pluginUri:"plugin://plugin.video.joyn/?mode=play_video&video_id=orf-sport-plus-at&stream_type=LIVE"}
];
CHANNELS.push(...SPORTS_CHANNELS);

const $=id=>document.getElementById(id);const FEATURED_CHANNEL=CHANNELS.find(c=>c.featured);let selected=FEATURED_CHANNEL,hls=null,heroHls=null,requestNo=0,epgData=new Map(),addonType="tv",addonReady=null;
async function getJSON(url){let last;for(let attempt=0;attempt<3;attempt++){try{const r=await fetch(url,{method:"GET",mode:"cors",cache:"no-store",headers:{Accept:"application/json"}});if(!r.ok){const error=Error("HTTP "+r.status+" — "+url);if(r.status<500&&r.status!==429)throw error;last=error}else{const type=r.headers.get("content-type")||"";if(!type.includes("json")){const body=await r.text();throw Error("Resposta não JSON ("+type+"): "+body.slice(0,120))}return await r.json()}}catch(e){last=e;if(attempt===2||(/^HTTP 4/.test(e.message)&&!/^HTTP 429/.test(e.message)))throw e}await new Promise(resolve=>setTimeout(resolve,700*(attempt+1)))}throw last||Error("Falha de ligação ao addon")}

function tick(){const el=$("clock");if(el)el.textContent=new Intl.DateTimeFormat("pt-PT",{hour:"2-digit",minute:"2-digit"}).format(new Date())}
const EPG_URLS=["./epg/PT1.xml.gz"];
let epgLoaded=false,epgLoading=null;
function xmltvDate(v){const m=String(v||"").match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/);if(!m)return NaN;return Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+m[6])-(/([+-])(\d{2})(\d{2})/.test(v)?((v.match(/([+-])(\d{2})(\d{2})/)||[])[1]==="+"?1:-1)*((+(v.match(/([+-])(\d{2})(\d{2})/)||[])[2])*60+(+(v.match(/([+-])(\d{2})(\d{2})/)||[])[3]))*60000:0)}
async function loadEpg(){if(epgLoaded)return true;if(epgLoading)return epgLoading;epgLoading=(async()=>{for(const url of EPG_URLS){try{const r=await fetch(url,{cache:"no-store"});if(!r.ok)throw Error("HTTP "+r.status);let text;if(url.endsWith(".gz")){if(!("DecompressionStream"in window))throw Error("Este Android não suporta descompressão gzip");const stream=r.body.pipeThrough(new DecompressionStream("gzip"));text=await new Response(stream).text()}else text=await r.text();const doc=new DOMParser().parseFromString(text,"application/xml");if(doc.querySelector("parsererror"))throw Error("XMLTV inválido");epgData.clear();doc.querySelectorAll("programme").forEach(p=>{const id=p.getAttribute("channel");if(!epgData.has(id))epgData.set(id,[]);epgData.get(id).push({start:xmltvDate(p.getAttribute("start")),stop:xmltvDate(p.getAttribute("stop")),title:p.querySelector("title")?.textContent?.trim()||"Programa",desc:p.querySelector("desc")?.textContent?.trim()||""})});epgData.forEach(rows=>rows.sort((x,y)=>x.start-y.start));if(!epgData.size)throw Error("O XMLTV não contém programas");epgLoaded=true;renderFeaturedEpg();renderChannelEpg();return true}catch(e){console.warn("EPG:",url,e.message)}}renderFeaturedEpg();return false})();return epgLoading}
function programmeFor(channel,now=Date.now()){
 const candidates=[channel.epg,channel.epg?.replace(/\.pt$/i,""),channel.name+".pt",channel.name.replace(/\s+/g,"")+".pt"];
 const norm=v=>String(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
 let rows=[];for(const id of candidates){if(id&&epgData.has(id)){rows=epgData.get(id);break}}
 if(!rows.length){const target=norm(channel.epg||channel.name);for(const [id,list] of epgData){const key=norm(id);if(key===target||key.startsWith(target)||target.startsWith(key)){rows=list;break}}}
 const current=rows.find(p=>p.start<=now&&p.stop>now),next=current&&rows.find(p=>p.start>=current.stop);
 return {current,next};
}
function timeLabel(value){return new Intl.DateTimeFormat("pt-PT",{hour:"2-digit",minute:"2-digit"}).format(new Date(value))}
function renderFeaturedEpg(){const root=$("featuredProgramme");if(!root)return;const now=Date.now(),{current,next}=programmeFor(FEATURED_CHANNEL,now);root.innerHTML="";const tag=document.createElement("span");tag.textContent="PROGRAMAÇÃO · "+timeLabel(now);root.append(tag);const title=document.createElement("b");title.textContent=current?.title||"Programação não disponível";root.append(title);if(current){const progress=document.createElement("div");progress.className="hero-progress";const fill=document.createElement("i");fill.style.width=Math.max(0,Math.min(100,(now-current.start)/(current.stop-current.start)*100))+"%";progress.append(fill);root.append(progress);const times=document.createElement("small");times.textContent=timeLabel(current.start)+" – "+timeLabel(current.stop);root.append(times)}if(next){const n=document.createElement("small");n.className="epg-next";n.textContent="A seguir · "+next.title;root.append(n)}}
function renderChannelEpg(){const now=Date.now();document.querySelectorAll(".channel-card").forEach(card=>{const channel=CHANNELS.find(c=>c.id===card.dataset.id);if(!channel)return;const info=card.querySelector(".card-epg");if(!info)return;const {current}=programmeFor(channel,now);const title=info.querySelector(".card-programme");const times=info.querySelector(".card-times");const fill=info.querySelector(".card-progress i");title.textContent=current?.title||"Programação indisponível";times.textContent=current?timeLabel(current.start)+" – "+timeLabel(current.stop):"EPG indisponível";fill.style.width=current?Math.max(0,Math.min(100,(now-current.start)/(current.stop-current.start)*100))+"%":"0%";card.classList.toggle("has-epg",!!current)})}

function renderChannels(){const root=$("channels");root.innerHTML="";CHANNELS.forEach(c=>{const b=document.createElement("button");b.className="channel-card"+(c===selected?" selected":"");b.type="button";b.dataset.id=c.id;b.setAttribute("aria-label","Ver "+c.name);const art=document.createElement("div");art.className="channel-logo";const img=document.createElement("img");img.src=c.logo;img.alt=c.name;img.loading="lazy";img.onerror=()=>{img.style.display="none";art.classList.add("logo-missing")};art.append(img);const meta=document.createElement("div");meta.className="card-meta";const name=document.createElement("span");name.className="card-name";name.textContent=c.name;const info=document.createElement("div");info.className="card-epg";const programme=document.createElement("span");programme.className="card-programme";const progress=document.createElement("div");progress.className="card-progress";const fill=document.createElement("i");progress.append(fill);const times=document.createElement("small");times.className="card-times";info.append(programme,progress,times);meta.append(name,info);b.append(art,meta);root.append(b)});root.querySelectorAll(".channel-card").forEach(b=>b.addEventListener("click",()=>{const channel=CHANNELS.find(c=>c.id===b.dataset.id);if(channel)play(channel)}));renderChannelEpg()}
function selectChannel(c,autoplay=false){selected=c;document.querySelectorAll(".channel-card").forEach(x=>x.classList.toggle("selected",x.dataset.id===c.id));if(autoplay)previewFeatured(FEATURED_CHANNEL);renderFeaturedEpg()}

async function checkAddon(){
 try{
  const manifest=await getJSON(ADDON);
  const resources=(manifest.resources||[]).map(r=>typeof r==="string"?r:r.name);
  if(!resources.includes("stream"))throw Error("O manifesto do addon não anuncia emissões.");
  addonType=(manifest.types||[]).includes("tv")?"tv":(manifest.types||[])[0]||"tv";
  const catalogInfo=(manifest.catalogs||[]).find(x=>x.type===addonType);
  if(!catalogInfo)throw Error("O addon não publicou catálogo de TV.");
  const catalog=await getJSON(ADDON_BASE+"/catalog/"+encodeURIComponent(addonType)+"/"+encodeURIComponent(catalogInfo.id)+".json");
  const metas=catalog.metas||[];
  const aliases={"RTP 1":["RTP1"],"RTP 3":["RTP Notícias"],"Euronews":["Euronews PT"],"Canal 11":["Canal 11 Internacional"]};
  const norm=v=>(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
  const addonChannels=CHANNELS.filter(channel=>!channel.pluginUri&&!channel.directUrl);
  for(const channel of addonChannels){
   const suffix=channel.id.replace(/\./g,":");
   const exactId="tvpt:"+suffix;
   const byId=metas.find(m=>m.id===exactId||String(m.id||"").endsWith(":"+suffix));
   const names=[channel.name,...(aliases[channel.name]||[])].map(norm);
   const byName=metas.find(m=>names.includes(norm(m.name)));
   const meta=byId||byName;
   channel.streamId=meta?.id||null;
   channel.addonAvailable=!!meta;
  }
  const available=addonChannels.filter(c=>c.addonAvailable).length;
  console.info("KM TV addon:",available+"/"+addonChannels.length+" canais associados",addonChannels.filter(c=>!c.addonAvailable).map(c=>c.name));
  if(!available)throw Error("O catálogo do addon não devolveu nenhum dos canais KM TV.");
  return true;
 }catch(e){console.error("KM TV addon:",e);return false}
}
async function streamFor(c){
 if(c.directUrl)return {url:c.directUrl,type:/\.m3u8(?:$|[?#])/i.test(c.directUrl)?"hls":"http"};
 if(c.addonBase&&c.streamId){
  const endpoint=c.addonBase+"/stream/"+encodeURIComponent(c.addonType)+"/"+encodeURIComponent(c.streamId)+".json";
  const data=await getJSON(endpoint);
  const streams=(data.streams||[]).filter(x=>typeof x.url==="string"&&/^https?:\/\//i.test(x.url));
  if(!streams.length)throw Error(c.name+": o addon não devolveu um URL HTTP de reprodução.");
  streams.sort((a,b)=>((a.type==="hls"||/\.m3u8(?:$|[?#])/i.test(a.url)?0:1)-(b.type==="hls"||/\.m3u8(?:$|[?#])/i.test(b.url)?0:1)));
  return streams[0];
 }
 if(c.pluginUri)throw Error(c.name+" está catalogado, mas a fonte é exclusiva do Kodi e não pode ser reproduzida diretamente pelo ExoPlayer. É necessário um fluxo HTTP autorizado.");
 const ready=await addonReady;
 if(!ready)throw Error("Não foi possível contactar o addon de TV.");
 if(!c.streamId)throw Error(c.name+" não foi encontrado no catálogo dos canais.");
 const endpoint=ADDON_BASE+"/stream/"+encodeURIComponent(addonType)+"/"+encodeURIComponent(c.streamId)+".json";
 const data=await getJSON(endpoint);
 const streams=(data.streams||[]).filter(x=>typeof x.url==="string"&&/^https?:\/\//i.test(x.url));
 if(!streams.length)throw Error("O addon não devolveu nenhuma emissão para "+c.name+".");
 const score=x=>x.type==="hls"||/\.m3u8(?:$|[?#])/i.test(x.url)?0:x.type==="mp4"||/\.mp4(?:$|[?#])/i.test(x.url)?1:2;
 streams.sort((a,b)=>score(a)-score(b));
 return streams[0];
}
async function play(c){selected=c;selectChannel(c,false);try{localStorage.setItem("km-tv-last-channel",c.id)}catch(e){}const fv=$("featureVideo");if(fv)fv.pause();if(heroHls){heroHls.destroy();heroHls=null}if(window.KMTVNative&&typeof window.KMTVNative.stopPreview==="function")window.KMTVNative.stopPreview();const req=++requestNo;$("player").hidden=false;$("playingTitle").textContent=c.name;$("playerLogo").src=c.logo;$("playerLogo").alt=c.name;$("message").hidden=false;$("message").innerHTML="<i></i><b>A pedir emissão ao addon…</b><span></span>";$("message").querySelector("span").textContent=c.name;$("playStatus").textContent="A ligar ao canal";const v=$("video");v.pause();v.removeAttribute("src");v.load();if(hls){hls.destroy();hls=null}try{const stream=await streamFor(c);if(req!==requestNo)return;if(window.KMTVNative&&typeof window.KMTVNative.play==="function"){window.KMTVNative.play(stream.url,c.name);$("message").hidden=true;$("playStatus").textContent="A reproduzir · "+c.name;return}const isHls=stream.type==="hls"||/\.m3u8(?:$|[?#])/i.test(stream.url);if(isHls&&window.Hls&&Hls.isSupported()){hls=new Hls({enableWorker:true,lowLatencyMode:true,backBufferLength:30});hls.on(Hls.Events.ERROR,(_,d)=>{if(req===requestNo&&d.fatal)playerError("Falha na emissão HLS: "+(d.details||d.type||"erro de rede/descodificação")+".")});hls.on(Hls.Events.MANIFEST_PARSED,()=>{if(req!==requestNo)return;$("message").hidden=true;v.play().then(()=>$("playStatus").textContent="A reproduzir · "+c.name).catch(()=>$("playStatus").textContent="Carrega em play para iniciar")});hls.loadSource(stream.url);hls.attachMedia(v);$("message").querySelector("b").textContent="A carregar emissão…"}else if(isHls&&v.canPlayType("application/vnd.apple.mpegurl")){v.src=stream.url;$("message").hidden=true;v.play().then(()=>$("playStatus").textContent="A reproduzir · "+c.name).catch(()=>$("playStatus").textContent="Carrega em play para iniciar")}else if(/\.mp4(?:$|[?#])/i.test(stream.url)||stream.type==="mp4"){v.src=stream.url;$("message").hidden=true;v.play().then(()=>$("playStatus").textContent="A reproduzir · "+c.name).catch(()=>$("playStatus").textContent="Carrega em play para iniciar")}else throw Error("O addon devolveu um formato que este leitor não suporta: "+(stream.type||"desconhecido")+".")}catch(e){if(req===requestNo)playerError(e.message)}}
function playerError(msg){$("message").querySelector("i").style.display="none";$("message").hidden=false;$("message").innerHTML="<b>Não foi possível iniciar este canal</b><span></span>";$("message").querySelector("span").textContent=msg;$("playStatus").textContent="Erro de reprodução";console.error("KM TV playback:",selected?.name,msg)}
function closePlayer(){requestNo++;const native=window.KMTVNative&&typeof window.KMTVNative.close==="function";if(native)window.KMTVNative.close();const v=$("video");v.pause();v.removeAttribute("src");v.load();if(hls){hls.destroy();hls=null}$("player").hidden=true;if(!native)previewFeatured(FEATURED_CHANNEL)}window.KMTVNativeClosed=channelName=>{$("player").hidden=true;$("playStatus").textContent="Em direto";const restored=CHANNELS.find(c=>c.name===channelName);if(restored){selected=restored;document.querySelectorAll(".channel-card").forEach(x=>x.classList.toggle("selected",x.dataset.id===restored.id))}previewFeatured(FEATURED_CHANNEL)};window.KMTVNativeError=msg=>{$("player").hidden=false;playerError("Leitor Android: "+msg)};window.KMTVNativePreviewError=msg=>{console.warn("Leitor nativo do destaque:",msg);if(FEATURED_CHANNEL&&$("player").hidden)previewFeatured(FEATURED_CHANNEL,true)};
document.querySelector(".feature-art").addEventListener("click",e=>{if(!e.target.closest(".feature-art"))return;e.preventDefault();e.stopPropagation();play(FEATURED_CHANNEL)});$("back").onclick=closePlayer;$("video").addEventListener("click",closePlayer);$("retry").onclick=()=>selected&&play(selected);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("player").hidden){closePlayer();return}if(!$("player").hidden)return;if(e.key==="ArrowRight"||e.key==="ArrowLeft"){const cards=[...document.querySelectorAll(".channel-card")],i=cards.indexOf(document.activeElement);if(i>=0){e.preventDefault();cards[Math.max(0,Math.min(cards.length-1,i+(e.key==="ArrowRight"?1:-1)))].focus()}}if(e.key==="Enter"&&document.activeElement.classList.contains("channel-card"))document.activeElement.click()});
let previewRequest=0;
function setFeatureLoading(loading){
 const art=$(".feature-art");
 if(art)art.classList.toggle("is-loading",!!loading);
}
window.KMTVNativePreviewReady=()=>setFeatureLoading(false);
const featureVideo=$("featureVideo");
if(featureVideo){
 featureVideo.addEventListener("playing",()=>setFeatureLoading(false));
 featureVideo.addEventListener("error",()=>setFeatureLoading(false));
}
async function previewFeatured(c,forceWeb=false){
 const v=$("featureVideo"),art=$(".feature-art");if(!v||!c||$("player")&&!$("player").hidden)return;
 const req=++previewRequest;
 setFeatureLoading(true);
 try{
  const stream=await streamFor(c);if(req!==previewRequest||c!==FEATURED_CHANNEL)return;
  const isHls=stream.type==="hls"||/\.m3u8(?:$|[?#])/i.test(stream.url);
  if(!forceWeb&&window.KMTVNative&&typeof window.KMTVNative.preview==="function"&&art){
   const rect=art.getBoundingClientRect(),dpr=window.devicePixelRatio||1;
   window.KMTVNative.preview(stream.url,c.name,rect.left*dpr,rect.top*dpr,rect.width*dpr,rect.height*dpr);
   v.pause();v.removeAttribute("src");v.load();return;
  }
  v.muted=false;v.volume=1;v.autoplay=true;v.playsInline=true;
  if(heroHls){heroHls.destroy();heroHls=null}
  v.pause();v.removeAttribute("src");v.load();
  if(isHls&&window.Hls&&Hls.isSupported()){
   heroHls=new Hls({enableWorker:true,lowLatencyMode:true,backBufferLength:15,manifestLoadingTimeOut:20000,levelLoadingTimeOut:20000});
   heroHls.on(Hls.Events.MANIFEST_PARSED,()=>{if(req===previewRequest)v.play().catch(()=>{})});
   heroHls.on(Hls.Events.ERROR,(_,d)=>{if(req===previewRequest&&d.fatal)console.warn("Pré-visualização do destaque:",d.details)});
   heroHls.loadSource(stream.url);heroHls.attachMedia(v);
  }else{v.src=stream.url;v.play().catch(()=>{})}
 }catch(e){setFeatureLoading(false);console.warn("Pré-visualização do destaque indisponível:",e.message)}
}
window.addEventListener("resize",()=>{if(selected&&$("player").hidden){clearTimeout(window.kmTvPreviewResize);window.kmTvPreviewResize=setTimeout(()=>previewFeatured(FEATURED_CHANNEL),220)}});


const MEUFUTEBOL_MANIFEST="https://meufutebol.oneplayhd.com/manifest.json";
async function loadMeuFutebol(){
 try{
  const manifest=await getJSON(MEUFUTEBOL_MANIFEST);
  const base=MEUFUTEBOL_MANIFEST.replace(/\/manifest\.json(?:\?.*)?$/,"");
  const resources=(manifest.resources||[]).map(r=>typeof r==="string"?r:r.name);
  if(!resources.includes("stream"))throw Error("O manifesto não disponibiliza o recurso stream.");
  const types=(manifest.types||[]).filter(t=>t==="tv"||t==="channel");
  if(!types.length)throw Error("O addon não anuncia canais TV/channel.");
  const existing=new Set(CHANNELS.map(c=>vavooNorm(c.name)));
  let added=0;
  for(const type of types){
   const catalogs=(manifest.catalogs||[]).filter(c=>c.type===type);
   for(const catalog of catalogs){
    const data=await getJSON(base+"/catalog/"+encodeURIComponent(type)+"/"+encodeURIComponent(catalog.id)+".json");
    for(const meta of (data.metas||[])){
     const name=String(meta.name||meta.title||"").trim();
     if(!name||existing.has(vavooNorm(name))||!meta.id)continue;
     CHANNELS.push({id:"meufutebol."+String(meta.id).replace(/[^a-z0-9._:-]/gi,"-"),name,logo:meta.logo||manifest.logo||"",epg:meta.id,source:"Meu Futebol · Stremio",addonBase:base,addonType:type,streamId:meta.id});
     existing.add(vavooNorm(name));added++;
    }
   }
  }
  if(added){renderChannels();console.info("KM TV Meu Futebol:",added+" canais importados.");}
  else console.info("KM TV Meu Futebol: não foram encontrados canais novos no catálogo.");
  return added;
 }catch(error){console.warn("KM TV Meu Futebol: importação indisponível:",error.message);return 0}
}

const VAVOO_PLAYLIST_URL="https://raw.githubusercontent.com/michaz1988/michaz1988.github.io/main/tv.m3u";
function vavooNorm(value){return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"")}
async function loadVavooPlaylist(){
 try{
  const response=await fetch(VAVOO_PLAYLIST_URL,{cache:"no-store",headers:{Accept:"audio/x-mpegurl,text/plain"}});
  if(!response.ok)throw Error("HTTP "+response.status);
  const source=await response.text();
  if(!source.trimStart().startsWith("#EXTM3U"))throw Error("A lista recebida não é M3U.");
  const lines=source.split(/\r?\n/);let meta=null,added=0;
  const existing=new Set(CHANNELS.map(c=>vavooNorm(c.name)));
  for(const line of lines){
   if(line.startsWith("#EXTINF:")){
    const attrs={};for(const match of line.matchAll(/([\w-]+)="([^"]*)"/g))attrs[match[1].toLowerCase()]=match[2];
    const comma=line.indexOf(",");meta={name:comma>=0?line.slice(comma+1).trim():"Canal",logo:attrs["tvg-logo"]||"",epg:attrs["tvg-id"]||"",group:attrs["group-title"]||""};
   }else if(line.trim()&&!line.trim().startsWith("#")&&meta){
    const uri=line.trim(),name=meta.name||"Canal";
    if(!existing.has(vavooNorm(name))){
     const id="vavoo."+String(meta.epg||name).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
     CHANNELS.push({id,name,logo:meta.logo||"",epg:meta.epg||"",source:"VAVOO playlist",...( /^https?:\/\//i.test(uri)?{directUrl:uri}:{pluginUri:uri})});
     existing.add(vavooNorm(name));added++;
    }
    meta=null;
   }
  }
  console.info("KM TV VAVOO:",added+" canais importados da lista pública.");
  renderChannels();
  return added;
 }catch(error){console.warn("KM TV VAVOO: não foi possível importar a lista:",error.message);return 0}
}

const M3UPT_PLAYLIST_URL="https://m3upt.com/iptv";
async function loadM3UPTPlaylist(){
 try{
  const response=await fetch(M3UPT_PLAYLIST_URL,{cache:"no-store",headers:{Accept:"audio/x-mpegurl,application/vnd.apple.mpegurl,text/plain"}});
  if(!response.ok)throw Error("HTTP "+response.status);
  const source=await response.text();
  if(!source.trimStart().startsWith("#EXTM3U"))throw Error("A resposta M3UPT não é uma lista M3U.");
  const allowed=new Set(["rtp1","rtp2","rtp3","rtpnoticias","rtpmemoria","rtpacores","rtpmadeira","rtpafrica","rtpinternacional","sic","sicnoticias","cnnportugal","cnnbrasil","tvi","tviinternacional","tvificcao","tvireality","v+tvi","portocanal","canal11internacional","artv","euronewspt","fueltv","redbulltv","fashiontv"]);
  const existing=new Set(CHANNELS.map(c=>vavooNorm(c.name)));
  const lines=source.split(/\r?\n/);let meta=null,added=0;
  for(const line of lines){
   if(line.startsWith("#EXTINF:")){
    const attrs={};for(const match of line.matchAll(/([\\w-]+)="([^"]*)"/g))attrs[match[1].toLowerCase()]=match[2];
    const comma=line.indexOf(",");meta={name:comma>=0?line.slice(comma+1).trim():"Canal",logo:attrs["tvg-logo"]||"",epg:attrs["tvg-id"]||"",group:attrs["group-title"]||""};
   }else if(line.trim()&&!line.trim().startsWith("#")&&meta){
    const uri=line.trim(),name=meta.name||"Canal",key=vavooNorm(name);
    if((!meta.group||/tv/i.test(meta.group))&&allowed.has(key)&&!existing.has(key)&&/^https?:\/\//i.test(uri)){
     CHANNELS.push({id:"m3upt."+String(meta.epg||name).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""),name,logo:meta.logo,epg:meta.epg,source:"M3UPT · emissão pública",directUrl:uri});
     existing.add(key);added++;
    }
    meta=null;
   }
  }
  console.info("KM TV M3UPT:",added+" canais portugueses novos importados.");
  if(added)renderChannels();
  return added;
 }catch(error){console.warn("KM TV M3UPT: importação indisponível:",error.message);return 0}
}

let startupChannel=FEATURED_CHANNEL;renderChannels();loadVavooPlaylist();loadMeuFutebol();loadM3UPTPlaylist();$("heroTitle").textContent=FEATURED_CHANNEL.name;$("heroLogo").src=FEATURED_CHANNEL.logo;$("heroLogo").alt=FEATURED_CHANNEL.name;$("featureMark").src=FEATURED_CHANNEL.logo;$("featureMark").alt=FEATURED_CHANNEL.name;selectChannel(FEATURED_CHANNEL,false);tick();setInterval(tick,30000);addonReady=checkAddon();addonReady.then(ok=>{if(ok)previewFeatured(FEATURED_CHANNEL)});loadEpg();setInterval(()=>{renderFeaturedEpg();renderChannelEpg();},60000);if("serviceWorker"in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("./sw.js").catch(console.warn);
