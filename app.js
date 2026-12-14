const ADDON="https://tvs-de-portugal.fly.dev/tv/rtp.rtp1,rtp.rtp2,sic.sic,tvi.tvi,rtp.rtp3,sic.sicnoticias,tvi.cnn,pt.euronews,rtp.rtpmemoria,tvi.tvi_ficcao,tvi.tvi_direct,tvi.vmais,sic.sicreplay,sic.sicaltadefinicao,rtp.rtpinternacional,tvi.tvi_internacional,rtp.rtpafrica,pt.canal11,pt.portocanal/manifest.json";
const $=id=>document.getElementById(id);
const base=ADDON.replace(/\/manifest\.json(?:\?.*)?$/,"");
let channels=[],shown=[],selected=null,hls=null,filter="all",query="",requestNo=0;
async function json(url){const r=await fetch(url,{headers:{Accept:"application/json"}});if(!r.ok)throw Error("HTTP "+r.status+" ao consultar "+new URL(url).pathname);return r.json()}
function category(c){const s=[c.name,c.description,...(c.genres||[])].join(" ").toLowerCase();if(/sport|desporto|futebol|canal 11/.test(s))return"Desporto";if(/news|not[ií]cia|cnn|euronews/.test(s))return"Notícias";if(/film|filme|cinema|s[eé]rie|ficção/.test(s))return"Filmes & Séries";if(/document|natureza|hist[oó]ria/.test(s))return"Documentários";if(/infantil|kids|junior/.test(s))return"Infantil";if(/music|m[uú]sica/.test(s))return"Música";if(/entretenimento|show|concurso/.test(s))return"Entretenimento";return"Todos os Canais"}
async function load(){
 try{
  $("status").textContent="A consultar manifesto…";
  const m=await json(ADDON);
  $("heroDesc").textContent=m.description||"Os teus canais portugueses favoritos, numa experiência moderna.";
  const resources=(m.resources||[]).map(x=>typeof x==="string"?x:x.name);
  if(!resources.includes("catalog"))throw Error("O manifesto não anuncia o recurso catalog. Não é possível descobrir a lista de canais por este protocolo.");
  const catalogs=m.catalogs||[];
  if(!catalogs.length)throw Error("O addon não publicou catálogos no manifesto. A lista de canais não pode ser obtida automaticamente.");
  $("subheading").textContent="A obter "+catalogs.length+" catálogo(s)…";
  const results=await Promise.allSettled(catalogs.map(c=>json(base+"/catalog/"+encodeURIComponent(c.type||"tv")+"/"+encodeURIComponent(c.id)+".json")));
  const all=[];
  results.forEach((r,i)=>{if(r.status==="fulfilled")for(const x of (r.value.metas||[]))all.push({...x,type:catalogs[i].type||"tv"});else console.warn("Catálogo indisponível",catalogs[i],r.reason)});
  const seen=new Set();
  channels=all.filter(c=>{const id=c.id||c.name;if(!id||seen.has(id))return false;seen.add(id);return true});
  if(!channels.length)throw Error("O addon respondeu ao manifesto, mas não devolveu canais nos catálogos.");
  $("dot").classList.add("online");$("status").textContent="Addon ligado";render();
 }catch(e){console.error(e);$("dot").classList.remove("online");$("status").textContent="Falha ao ligar ao addon";$("subheading").textContent=e.message;$("channels").innerHTML='<div class="empty">Não foi possível carregar os canais.<br>Verifica a disponibilidade do addon e as permissões CORS.</div>'}
}
function render(){
 shown=channels.filter(c=>(filter==="all"||category(c)===filter)&&((c.name||"")+" "+(c.description||"")).toLowerCase().includes(query));
 $("count").textContent=shown.length+" canais";$("subheading").textContent=shown.length?"Seleciona um canal para começar a ver":"Sem canais para este filtro.";
 const root=$("channels");root.innerHTML="";
 if(!shown.length){root.innerHTML='<div class="empty">Não foram encontrados canais.</div>';return}
 shown.forEach((c,i)=>{
  const card=document.createElement("article");card.className="card"+(selected?.id===c.id?" selected":"");card.tabIndex=0;card.setAttribute("role","button");card.setAttribute("aria-label","Ver "+(c.name||"canal"));
  const art=document.createElement("div");art.className="art";
  const image=c.logo||c.poster||c.background;
  if(image){const img=document.createElement("img");img.src=image;img.alt="";img.loading="lazy";img.onerror=()=>{img.remove();fallback()};art.append(img)}
  else fallback();
  function fallback(){if(art.querySelector(".fallback"))return;const f=document.createElement("b");f.className="fallback";f.textContent=(c.name||"KM").slice(0,14);art.append(f)}
  const n=document.createElement("span");n.className="number";n.textContent=String(i+1).padStart(2,"0")+"  "+(c.name||"Canal");art.append(n);
  const info=document.createElement("div");info.className="info";const name=document.createElement("div");name.className="name";name.textContent=c.name||"Canal";
  const meta=document.createElement("div");meta.className="meta";meta.innerHTML="<span>Disponível no addon</span><span>LIVE</span>";info.append(name,meta);card.append(art,info);
  card.onclick=()=>play(c);card.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();play(c)}};root.append(card)
 })
}
async function streamFor(c){const d=await json(base+"/stream/"+encodeURIComponent(c.type||"tv")+"/"+encodeURIComponent(c.id)+".json");const s=(d.streams||[]).find(x=>x.url);if(!s)throw Error("O addon não devolveu um URL de stream para este canal.");return s}
async function play(c){
 const myRequest=++requestNo;selected=c;$("player").hidden=false;$("playingTitle").textContent=c.name;$("message").hidden=false;$("message").innerHTML='<i></i><b>A preparar emissão…</b><span>A pedir stream ao addon.</span>';
 const v=$("video");v.pause();v.removeAttribute("src");v.load();if(hls){hls.destroy();hls=null}
 try{
  const s=await streamFor(c);if(myRequest!==requestNo)return;
  $("message").hidden=true;
  if(window.Hls&&Hls.isSupported()&&(/\.m3u8(?:$|\?)/i.test(s.url)||s.type==="hls")){hls=new Hls({enableWorker:true,lowLatencyMode:true});hls.loadSource(s.url);hls.attachMedia(v);hls.on(Hls.Events.ERROR,(_,d)=>{if(d.fatal)fail("O stream terminou ou não pode ser descodificado.")})}
  else{v.src=s.url}
  v.play().catch(()=>{$("playStatus").textContent="Carrega em play para iniciar"});$("playStatus").textContent="A reproduzir em direto"
 }catch(e){if(myRequest===requestNo)fail(e.message)}
}
function fail(msg){$("message").hidden=false;$("message").innerHTML="<b>Não foi possível iniciar este canal</b><span></span>";$("message").querySelector("span").textContent=msg;$("playStatus").textContent="Erro de reprodução"}
function close(){requestNo++;const v=$("video");v.pause();v.removeAttribute("src");v.load();if(hls){hls.destroy();hls=null}$("player").hidden=true}
$("back").onclick=close;$("retry").onclick=()=>selected&&play(selected);
$("watch").onclick=()=>{const c=channels.find(x=>/rtp.?1/i.test(x.name||""))||channels[0];if(c)play(c);else $("channels").scrollIntoView({behavior:"smooth"})};
$("browse").onclick=()=>$("channels").scrollIntoView({behavior:"smooth"});
$("nav").onclick=e=>{const b=e.target.closest("[data-filter]");if(!b)return;filter=b.dataset.filter;document.querySelectorAll("nav button").forEach(x=>x.classList.toggle("active",x===b));$("heading").textContent=filter==="all"?"CANAIS DISPONÍVEIS":filter.toUpperCase();render()};
$("searchBtn").onclick=()=>{$("searchBox").hidden=!$("searchBox").hidden;if(!$("searchBox").hidden)$("search").focus()};
$("search").oninput=e=>{query=e.target.value.toLowerCase();render()};
document.onkeydown=e=>{
 if(e.key==="Escape"&&!$("player").hidden){close();return}
 if(!$("player").hidden)return;
 if(e.key==="/"&&document.activeElement.tagName!=="INPUT"){e.preventDefault();$("searchBox").hidden=false;$("search").focus()}
 if(["ArrowRight","ArrowLeft"].includes(e.key)&&document.activeElement.classList.contains("card")){e.preventDefault();const cards=[...$("channels").querySelectorAll(".card")],i=cards.indexOf(document.activeElement);cards[Math.max(0,Math.min(cards.length-1,i+(e.key==="ArrowRight"?1:-1))) ]?.focus()}
};
function tick(){const d=new Date();$("clock").textContent=new Intl.DateTimeFormat("pt-PT",{hour:"2-digit",minute:"2-digit"}).format(d);$("date").textContent=new Intl.DateTimeFormat("pt-PT",{weekday:"long",day:"numeric",month:"long"}).format(d)}
tick();setInterval(tick,30000);load();