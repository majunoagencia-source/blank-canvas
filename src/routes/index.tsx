import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, type FormEvent } from "react";
import { Home, Sparkles, Megaphone, Camera, MessageCircle, Tags, Settings, ArrowRight, Clock, Coins, Download, Menu, X } from "lucide-react";
import "../criarte.css";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Criarte Vendas — Menos dúvidas. Mais vendas." }, { name: "description", content: "Ferramentas para pequenas empreendedoras venderem melhor." }] }),
  component: Index,
});
const tools = [
  { title: "Preciso vender hoje", icon: Sparkles, description: "Organize seu plano de vendas do dia.", fields: ["Nome do produto", "Descrição do produto", "Preço de venda", "Quantidade disponível", "Público-alvo", "Meta de vendas", "Canal de divulgação"] },
  { title: "Criador de anúncios", icon: Megaphone, description: "Crie conteúdos para divulgar seus produtos.", fields: ["Nome do produto", "Características e diferenciais", "Preço", "Público-alvo", "Objetivo", "Plataforma", "Tom de comunicação", "Formato"] },
  { title: "Estúdio de fotos", icon: Camera, description: "Valorize suas fotos de produtos.", fields: [] },
  { title: "Mensagens inteligentes", icon: MessageCircle, description: "Comunique-se com seus clientes com confiança.", fields: ["Contexto da mensagem", "Situação", "Tom de comunicação"] },
  { title: "Criador de promoções", icon: Tags, description: "Planeje ofertas sem perder sua margem.", fields: ["Produto", "Custo de produção", "Preço normal de venda", "Quantidade disponível", "Margem mínima (%)", "Desconto (%)", "Meta de faturamento", "Objetivo da promoção"] },
];
const choices: Record<string, string[]> = {
  "Canal de divulgação": ["Instagram", "WhatsApp", "Facebook", "Presencial"],
  "Plataforma": ["Instagram", "Facebook", "WhatsApp"],
  "Tom de comunicação": ["Carinhoso", "Profissional", "Persuasivo", "Informal", "Objetivo"],
  "Formato": ["Legenda para Instagram", "Anúncio para Facebook", "Mensagem para WhatsApp", "Sequência de Stories", "Roteiro para Reels", "Anúncio patrocinado", "Descrição comercial"],
  "Situação": ["Primeiro atendimento", "Resposta de orçamento", "Cliente que não respondeu", "Cliente que achou caro", "Recuperação de clientes", "Fechamento de vendas", "Confirmação de pedidos", "Cobrança educada", "Agradecimento", "Pós-venda", "Divulgação de novidades"],
};
const numeric = ["Preço de venda", "Quantidade disponível", "Meta de vendas", "Preço", "Custo de produção", "Preço normal de venda", "Margem mínima (%)", "Desconto (%)", "Meta de faturamento"];
const money = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
function Index() {
  const [page, setPage] = useState(-1);
  const [menu, setMenu] = useState(false);
  const [name, setName] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [values, setValues] = useState<Record<string,string>>({});
  const [result, setResult] = useState("");
  const [photo, setPhoto] = useState("");
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [format, setFormat] = useState("original");
  const [mime, setMime] = useState("image/png");
  const [before, setBefore] = useState(false);
  useEffect(() => {
    try { setName(localStorage.getItem("criarte-name") || ""); setHistory(JSON.parse(localStorage.getItem("criarte-history") || "[]")); } catch { /* unavailable storage */ }
  }, []);
  function go(p:number) { setPage(p); setMenu(false); setValues({}); setResult(""); }
  function record(s:string) { const next = [s, ...history].slice(0, 10); setHistory(next); try { localStorage.setItem("criarte-history", JSON.stringify(next)); } catch { /* local storage unavailable */ } }
  function submit(e:FormEvent) {
    e.preventDefault();
    if (page === 4) {
      const cost = Number(values["Custo de produção"]), normal = Number(values["Preço normal de venda"]), discount = Number(values["Desconto (%)"]), minimum = Number(values["Margem mínima (%)"]), target = Number(values["Meta de faturamento"]), stock = Number(values["Quantidade disponível"]);
      const price = Math.round(normal * (1-discount/100)*100)/100;
      if (price <= 0 || cost < 0 || discount < 0 || discount >= 100 || minimum < 0 || minimum > 100) { setResult("Revise os valores: o preço promocional deve ser positivo e os percentuais válidos."); return; }
      const profit = price-cost, margin = profit/price*100, units = Math.ceil(target/price);
      setResult("Preço promocional: "+money(price)+"\nDesconto por unidade: "+money(normal-price)+"\nLucro bruto por unidade: "+money(profit)+"\nMargem bruta: "+margin.toFixed(2)+"%\nUnidades para a meta: "+units+(units>stock?" (estoque insuficiente)":"")+(margin<minimum?"\nAtenção: margem abaixo do mínimo informado.":""));
      record("Simulação de promoção");
    } else {
      try { localStorage.setItem("criarte-draft-"+page, JSON.stringify(values)); setResult("Rascunho salvo neste dispositivo. A geração por IA estará disponível após a integração segura do backend."); record("Rascunho: "+tools[page].title); } catch { setResult("Não foi possível salvar neste dispositivo."); }
    }
  }
  function exportPhoto() {
    if (!photo) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const sizes = format === "original" ? [img.naturalWidth,img.naturalHeight] : format.split("x").map(Number);
      canvas.width=sizes[0]; canvas.height=sizes[1];
      const ctx=canvas.getContext("2d"); if(!ctx) return;
      ctx.fillStyle="#fff"; ctx.fillRect(0,0,canvas.width,canvas.height);
      const scale=Math.min(canvas.width/img.naturalWidth,canvas.height/img.naturalHeight);
      const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
      ctx.filter="brightness("+brightness+"%) contrast("+contrast+"%) saturate("+saturation+"%)";
      ctx.drawImage(img,(canvas.width-w)/2,(canvas.height-h)/2,w,h);
      canvas.toBlob(blob=>{if(!blob){setResult("Não foi possível exportar a imagem.");return;}const url=URL.createObjectURL(blob); const a=document.createElement("a");a.href=url;a.download="criarte-foto."+(mime==="image/png"?"png":"jpg");a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);record("Foto exportada");},mime,0.92);
    }; img.onerror=()=>setResult("Imagem inválida."); img.src=photo;
  }
  const nav = [{title:"Início",icon:Home,p:-1}, ...tools.map((t,i)=>({title:t.title,icon:t.icon,p:i})), {title:"Perfil",icon:Settings,p:5}];
  return <div className="cv-shell">
    <aside className={"cv-sidebar "+(menu?"cv-open":"")}>
      <div className="cv-brand"><span className="cv-logo"><Sparkles size={23}/></span><div><b>Criarte<span> Vendas</span></b><small>Menos dúvidas. Mais vendas.</small></div></div>
      <div className="cv-nav-label">ESPAÇO DE TRABALHO</div>
      {nav.map(n=><button key={n.p} className={"cv-nav "+(page===n.p?"active":"")} onClick={()=>go(n.p)} aria-current={page===n.p?"page":undefined}><n.icon size={20}/>{n.title}</button>)}
      <div className="cv-credit"><Coins size={21}/><b>Créditos</b><small>Saldo disponível após conexão da conta.</small></div>
    </aside>
    <main className="cv-main">
      <header className="cv-header"><button className="cv-menu" aria-label="Abrir ou fechar menu" onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button><span>Seu espaço de criatividade e vendas</span><button className="cv-avatar" aria-label="Perfil" onClick={()=>go(5)}>{name ? name[0].toUpperCase():"C"}</button></header>
      {page===-1?<><section className="cv-intro"><span className="cv-eyebrow">SEU NEGÓCIO, SEU RITMO</span><h1>Olá, {name||"empreendedora"}!</h1><p>Pequenos passos hoje podem transformar suas vendas amanhã.</p></section>
      <section className="cv-hero"><div><span className="cv-eyebrow">COMECE POR AQUI</span><h2>Hoje é um ótimo dia<br/>para vender mais.</h2><p>Transforme seus produtos em oportunidades com um plano de ação.</p><button className="cv-primary" onClick={()=>go(0)}>Preciso vender hoje <ArrowRight size={18}/></button></div><Sparkles className="cv-hero-art" strokeWidth={0.65}/></section>
      <h2 className="cv-section">Suas ferramentas</h2><div className="cv-grid">{tools.map((t,i)=><button key={t.title} className="cv-card" onClick={()=>go(i)}><span className="cv-tool-icon"><t.icon size={24}/></span><b>{t.title}</b><p>{t.description}</p><span className="cv-link">Acessar ferramenta <ArrowRight size={15}/></span></button>)}</div>
      <section className="cv-panel"><h2><Clock size={19}/> Atividades recentes</h2>{history.length?history.map((h,i)=><p key={i}>{h}</p>):<p>Nenhuma atividade ainda. Experimente uma ferramenta para começar.</p>}</section></>
      :page===5?<section className="cv-panel"><h1>Seu perfil</h1><p>Preferências locais. A conta online será integrada na próxima fase.</p><form onSubmit={e=>{e.preventDefault();try{localStorage.setItem("criarte-name",name);setResult("Preferência salva.");}catch{setResult("Não foi possível salvar.");}}}><label>Seu nome<input required value={name} onChange={e=>setName(e.target.value)}/></label><button className="cv-primary">Salvar perfil</button></form>{result&&<p role="status">{result}</p>}</section>
      :<><button className="cv-back" onClick={()=>go(-1)}>← Voltar ao início</button><section className="cv-panel"><span className="cv-tool-icon">{(()=>{const Icon=tools[page].icon;return <Icon size={27}/>;})()}</span><h1>{tools[page].title}</h1><p>{tools[page].description}</p>
      {page===2?<div className="cv-photo"><label>Escolha uma foto<input type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>20*1024*1024){setResult("Limite de 20 MB por imagem.");return;}const r=new FileReader();r.onload=()=>{setPhoto(String(r.result));setResult("");};r.readAsDataURL(f);}}/></label>{photo&&<><img alt="Prévia do produto" src={photo} style={{filter:before?"none":"brightness("+brightness+"%) contrast("+contrast+"%) saturate("+saturation+"%)"}}/><button className="cv-back" onClick={()=>setBefore(!before)}>{before?"Mostrar depois":"Mostrar antes"}</button>{[{label:"Brilho",v:brightness,set:setBrightness},{label:"Contraste",v:contrast,set:setContrast},{label:"Saturação",v:saturation,set:setSaturation}].map(s=><label key={s.label}>{s.label}: {s.v}%<input type="range" min="0" max="200" value={s.v} onChange={e=>s.set(Number(e.target.value))}/></label>)}<label>Dimensões<select value={format} onChange={e=>setFormat(e.target.value)}>{["original","1080x1080","1080x1350","1080x1920"].map(f=><option key={f}>{f}</option>)}</select></label><label>Arquivo<select value={mime} onChange={e=>setMime(e.target.value)}><option value="image/png">PNG</option><option value="image/jpeg">JPEG</option></select></label><button className="cv-primary" onClick={exportPhoto}><Download size={18}/> Exportar foto</button></>}<p className="cv-note">Remoção de fundo e cenários com IA dependem da integração do backend.</p></div>
      :<form onSubmit={submit}>{tools[page].fields.map(f=><label key={f}>{f}{choices[f]?<select required value={values[f]||""} onChange={e=>setValues({...values,[f]:e.target.value})}><option value="">Selecione</option>{choices[f].map(c=><option key={c}>{c}</option>)}</select>:<input required type={numeric.includes(f)?"number":"text"} min={numeric.includes(f)?0:undefined} max={f.includes("(%)")?100:undefined} step={f==="Quantidade disponível"?"1":numeric.includes(f)?"0.01":undefined} value={values[f]||""} onChange={e=>setValues({...values,[f]:e.target.value})}/>}</label>)}{page!==4&&<p className="cv-note">A geração por IA ainda não está conectada. Você pode preparar e salvar seu rascunho localmente.</p>}<button className="cv-primary">{page===4?"Calcular promoção":"Salvar rascunho"}</button>{page!==4&&<button type="button" className="cv-back" onClick={()=>{try{const d=localStorage.getItem("criarte-draft-"+page);if(d){setValues(JSON.parse(d));setResult("Rascunho recuperado.");}else setResult("Nenhum rascunho salvo.");}catch{setResult("Não foi possível recuperar.");}}}>Recuperar rascunho</button>}</form>}{result&&<div className="cv-result" role="status">{result}</div>}</section></>}
      <footer>Criarte Vendas · Menos dúvidas. Mais vendas.</footer>
    </main>
    <nav className="cv-bottom" aria-label="Navegação móvel">{[nav[0],nav[1],nav[2],nav[3],nav[4],nav[5]].map((n,i)=><button key={n.p} onClick={()=>go(n.p)} className={page===n.p?"active":""} aria-label={n.title}><n.icon size={21}/><small>{["Início","Vender","Anúncios","Fotos","Mensagens","Ofertas"][i]}</small></button>)}</nav>
  </div>;
}
