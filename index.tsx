import { useState, useEffect, useRef, useCallback } from "react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

// ── THEME ──────────────────────────────────────────────────────────────────
const T = {
  bg:"#0F172A", surface:"#1E293B", card:"#1E293B", border:"#334155",
  text:"#F8FAFC", muted:"#94A3B8", accent:"#3B82F6",
  success:"#10B981", warning:"#F59E0B", danger:"#EF4444", purple:"#8B5CF6",
  gold:"#C4A46B", inputBg:"#0F172A",
};

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,6);
const MONTHS = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
const NOW = new Date();
const CUR_MONTH = MONTHS[NOW.getMonth()];
const CUR_YEAR  = NOW.getFullYear();

const GASTO_CATS = ["Materiales","Mano de Obra","Honorarios","Marketing","Otros"];
const statusCol  = s => ({vendida:T.success,reservada:T.warning,disponible:T.accent}[s]||T.muted);
const statusLbl  = s => ({vendida:"Vendida",reservada:"Reservada",disponible:"Disponible"}[s]||s);
const leadCol    = e => ({caliente:T.danger,tibio:T.warning,frío:T.muted}[e]||T.muted);

// ── BUILT-IN USERS ─────────────────────────────────────────────────────────
const BUILTIN_USERS = [
  { id:"sa", user:"superadmin", pass:"admin123", role:"superadmin", name:"Super Admin" },
  { id:"a1", user:"admin1",     pass:"dev123",   role:"admin",      name:"Admin Proyecto", devId:"" },
];

// ── STORAGE HELPERS ────────────────────────────────────────────────────────
const STORE_KEY = "inmocore_v2";
function loadStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
function saveStore(data) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch {}
}

const emptyDev = (name, id) => ({
  id, name,
  foto: null,
  ubicacion: "",
  descripcion: "",
  unidades: [],
  leads: [],
  cashflow: [],
  obra: [],
  inversores: [],
  propplan: { renders:[], plantas:[], planos:[], virtual:[], polys:{} },
});

const initState = () => {
  const s = loadStore();
  if (s) return s;
  const devId = uid();
  return {
    users: BUILTIN_USERS,
    desarrollos: [],
    session: null,
  };
};

// ── SMALL UI ───────────────────────────────────────────────────────────────
const s = (obj) => Object.entries(obj).map(([k,v])=>`${k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase())}:${v}`).join(';');

function Btn({ children, onClick, color, danger, secondary, sm, full, disabled }) {
  const bg = danger ? T.danger : secondary ? "transparent" : color || T.accent;
  const col = secondary ? T.muted : "#fff";
  return (
    <button onClick={onClick} disabled={disabled} style={{
      padding: sm ? "5px 12px" : "9px 18px",
      borderRadius: 8, border: secondary ? `1px solid ${T.border}` : "none",
      background: bg, color: col, cursor: disabled ? "default" : "pointer",
      fontWeight: 700, fontSize: sm ? 12 : 14, width: full ? "100%" : "auto",
      opacity: disabled ? 0.5 : 1, transition: "opacity .2s",
    }}>{children}</button>
  );
}

function Input({ label, value, onChange, type="text", placeholder="", textarea, rows=3 }) {
  const base = { width:"100%", padding:"8px 12px", borderRadius:8,
    border:`1px solid ${T.border}`, background:T.inputBg, color:T.text,
    fontSize:14, boxSizing:"border-box", fontFamily:"inherit" };
  return (
    <div style={{ marginBottom:12 }}>
      {label && <label style={{ display:"block", fontSize:12, color:T.muted, marginBottom:4 }}>{label}</label>}
      {textarea
        ? <textarea value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} rows={rows} style={base} />
        : <input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} style={base} />}
    </div>
  );
}

function Select({ label, value, onChange, options }) {
  return (
    <div style={{ marginBottom:12 }}>
      {label && <label style={{ display:"block", fontSize:12, color:T.muted, marginBottom:4 }}>{label}</label>}
      <select value={value} onChange={e=>onChange(e.target.value)} style={{
        width:"100%", padding:"8px 12px", borderRadius:8, border:`1px solid ${T.border}`,
        background:T.inputBg, color:T.text, fontSize:14,
      }}>
        {options.map(o => <option key={o.value||o} value={o.value||o}>{o.label||o}</option>)}
      </select>
    </div>
  );
}

function Modal({ title, onClose, children, wide }) {
  return (
    <div onClick={e=>e.target===e.currentTarget&&onClose()} style={{
      position:"fixed", inset:0, background:"#000a", zIndex:999,
      display:"flex", alignItems:"center", justifyContent:"center", padding:16,
    }}>
      <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:16,
        padding:24, width:"100%", maxWidth: wide ? 680 : 480, maxHeight:"90vh", overflowY:"auto" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
          <h3 style={{ margin:0, color:T.text, fontSize:18 }}>{title}</h3>
          <button onClick={onClose} style={{ background:"none", border:"none", fontSize:20, cursor:"pointer", color:T.muted }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function KPI({ label, value, sub, color }) {
  return (
    <div style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:12,
      padding:"14px 18px", flex:1, minWidth:130 }}>
      <p style={{ margin:0, fontSize:11, color:T.muted }}>{label}</p>
      <p style={{ margin:"6px 0 2px", fontSize:24, fontWeight:800, color:color||T.text }}>{value}</p>
      {sub && <p style={{ margin:0, fontSize:11, color:T.muted }}>{sub}</p>}
    </div>
  );
}

function Empty({ icon, msg }) {
  return (
    <div style={{ textAlign:"center", padding:"48px 20px", color:T.muted }}>
      <div style={{ fontSize:42, marginBottom:10 }}>{icon}</div>
      <p style={{ margin:0, fontSize:14 }}>{msg}</p>
    </div>
  );
}

function Badge({ label, color }) {
  return (
    <span style={{ fontSize:11, fontWeight:700, color, background:`${color}22`,
      padding:"2px 8px", borderRadius:20, display:"inline-block" }}>{label}</span>
  );
}

// ── IMAGE UPLOAD ────────────────────────────────────────────────────────────
function ImgUpload({ label, value, onChange, multiple }) {
  const toB64 = f => new Promise(res=>{
    const r = new FileReader();
    r.onload = e => res({ name:f.name, src:e.target.result });
    r.readAsDataURL(f);
  });
  const handle = async e => {
    const files = Array.from(e.target.files);
    const imgs = await Promise.all(files.map(toB64));
    if (multiple) onChange([...(value||[]), ...imgs]);
    else onChange(imgs[0]||null);
  };
  const previews = multiple ? (value||[]) : (value ? [value] : []);
  return (
    <div style={{ marginBottom:12 }}>
      {label && <label style={{ display:"block", fontSize:12, color:T.muted, marginBottom:4 }}>{label}</label>}
      <div style={{ border:`1px dashed ${T.border}`, borderRadius:8, padding:16, textAlign:"center",
        cursor:"pointer", position:"relative" }}>
        <input type="file" accept="image/*" multiple={multiple} onChange={handle}
          style={{ position:"absolute", inset:0, opacity:0, cursor:"pointer", width:"100%" }} />
        <p style={{ margin:0, color:T.muted, fontSize:13 }}>📎 {multiple?"Subir imágenes":"Subir imagen"}</p>
      </div>
      {previews.length > 0 && (
        <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginTop:8 }}>
          {previews.map((img,i) => (
            <div key={i} style={{ position:"relative" }}>
              <img src={img.src} style={{ width:72, height:54, objectFit:"cover", borderRadius:6,
                border:`1px solid ${T.border}` }} />
              <button onClick={()=> multiple
                ? onChange((value||[]).filter((_,j)=>j!==i))
                : onChange(null)
              } style={{ position:"absolute", top:2, right:2, background:"#000a", border:"none",
                color:"#fff", borderRadius:"50%", width:16, height:16, fontSize:10, cursor:"pointer",
                display:"flex", alignItems:"center", justifyContent:"center" }}>✕</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════
//  LOGIN
// ══════════════════════════════════════════════════════════════════════════
function Login({ onLogin }) {
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [err,  setErr]  = useState("");
  const submit = () => {
    const u = BUILTIN_USERS.find(u => u.user===user && u.pass===pass);
    if (!u) { setErr("Usuario o contraseña incorrectos"); return; }
    onLogin(u);
  };
  return (
    <div style={{ minHeight:"100vh", background:T.bg, display:"flex", alignItems:"center", justifyContent:"center" }}>
      <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:16,
        padding:36, width:"100%", maxWidth:380 }}>
        <div style={{ textAlign:"center", marginBottom:28 }}>
          <span style={{ fontSize:36 }}>🏢</span>
          <h1 style={{ margin:"8px 0 4px", color:T.accent, fontWeight:900, fontSize:24 }}>InmoCore</h1>
          <p style={{ margin:0, color:T.muted, fontSize:13 }}>Ingresá para continuar</p>
        </div>
        <Input label="Usuario" value={user} onChange={setUser} placeholder="tu usuario" />
        <Input label="Contraseña" value={pass} onChange={setPass} type="password" placeholder="••••••" />
        {err && <p style={{ color:T.danger, fontSize:13, marginBottom:12 }}>{err}</p>}
        <Btn onClick={submit} full>Ingresar</Btn>
        <p style={{ textAlign:"center", color:T.muted, fontSize:11, marginTop:16 }}>
          Demo: superadmin / admin123
        </p>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════
//  HOME — portfolio de desarrollos
// ══════════════════════════════════════════════════════════════════════════
function Home({ session, desarrollos, onSelect, onNew, onLogout }) {
  const visible = session.role==="superadmin"
    ? desarrollos
    : desarrollos.filter(d => session.devId ? d.id===session.devId : true);

  return (
    <div style={{ minHeight:"100vh", background:T.bg, color:T.text, fontFamily:"sans-serif" }}>
      {/* topbar */}
      <div style={{ background:T.surface, borderBottom:`1px solid ${T.border}`, padding:"0 24px",
        height:56, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <span style={{ fontSize:20 }}>🏢</span>
          <span style={{ fontWeight:900, fontSize:18, color:T.accent }}>InmoCore</span>
          <span style={{ fontSize:11, color:T.muted, background:`${T.accent}22`, padding:"2px 8px", borderRadius:20 }}>
            {session.role==="superadmin"?"SUPERADMIN":"ADMIN"}
          </span>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <span style={{ fontSize:13, color:T.muted }}>👤 {session.name}</span>
          {session.role==="superadmin" && <Btn onClick={onNew} sm>+ Nuevo Desarrollo</Btn>}
          <Btn onClick={onLogout} secondary sm>Cerrar sesión</Btn>
        </div>
      </div>
      <div style={{ padding:32 }}>
        <h2 style={{ margin:"0 0 24px", color:T.text, fontSize:22 }}>
          {session.role==="superadmin" ? "Todos los Desarrollos" : "Mis Desarrollos"}
        </h2>
        {visible.length === 0
          ? <Empty icon="🏗️" msg={session.role==="superadmin"
              ? "No hay desarrollos. Creá el primero."
              : "No tenés desarrollos asignados."} />
          : <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))", gap:20 }}>
              {visible.map(dev => {
                const vendidas = (dev.unidades||[]).filter(u=>u.status==="vendida").length;
                const total    = (dev.unidades||[]).length;
                const obraAvg  = (dev.obra||[]).length
                  ? Math.round((dev.obra||[]).reduce((a,e)=>a+Number(e.pct),0)/(dev.obra||[]).length) : 0;
                return (
                  <div key={dev.id} onClick={()=>onSelect(dev.id)}
                    style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:16,
                      cursor:"pointer", overflow:"hidden", transition:"transform .2s, border-color .2s" }}
                    onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-4px)";e.currentTarget.style.borderColor=T.accent}}
                    onMouseLeave={e=>{e.currentTarget.style.transform="translateY(0)";e.currentTarget.style.borderColor=T.border}}>
                    {dev.foto
                      ? <img src={dev.foto.src} style={{ width:"100%", height:160, objectFit:"cover" }} />
                      : <div style={{ width:"100%", height:160, background:T.bg, display:"flex",
                          alignItems:"center", justifyContent:"center", fontSize:48 }}>🏗️</div>}
                    <div style={{ padding:16 }}>
                      <h3 style={{ margin:"0 0 4px", color:T.text, fontSize:17 }}>{dev.name}</h3>
                      {dev.ubicacion && <p style={{ margin:"0 0 12px", color:T.muted, fontSize:13 }}>📍 {dev.ubicacion}</p>}
                      <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                        <Badge label={`${vendidas}/${total} vendidas`} color={T.success} />
                        <Badge label={`Obra ${obraAvg}%`} color={T.warning} />
                      </div>
                      {/* avance bar */}
                      <div style={{ marginTop:12, background:T.border, borderRadius:99, height:6 }}>
                        <div style={{ width:`${obraAvg}%`, background:T.warning, borderRadius:99, height:6, transition:"width .4s" }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════
//  DESARROLLO — shell con sidebar
// ══════════════════════════════════════════════════════════════════════════
const DEV_VIEWS = [
  { id:"dashboard",  icon:"🏠", label:"Dashboard"  },
  { id:"ventas",     icon:"💰", label:"Ventas"      },
  { id:"crm",        icon:"👥", label:"CRM"         },
  { id:"finanzas",   icon:"📊", label:"Finanzas"    },
  { id:"obra",       icon:"🏗️", label:"Obra"        },
  { id:"inversores", icon:"🤝", label:"Inversores"  },
  { id:"propplan",   icon:"🗺️", label:"PropPlan"    },
];

function DesarrolloShell({ dev, session, onUpdate, onBack, onExport }) {
  const [view, setView] = useState("dashboard");
  const update = patch => onUpdate({ ...dev, ...patch });

  const navBtn = (v) => (
    <button key={v.id} onClick={()=>setView(v.id)} style={{
      width:"100%", display:"flex", alignItems:"center", gap:10, padding:"10px 16px",
      background: view===v.id ? `${T.accent}22` : "transparent",
      borderLeft: view===v.id ? `3px solid ${T.accent}` : "3px solid transparent",
      border:"none", borderRight:"none", cursor:"pointer", textAlign:"left",
      color: view===v.id ? T.accent : T.muted,
      fontWeight: view===v.id ? 700 : 400, fontSize:14,
    }}><span>{v.icon}</span>{v.label}</button>
  );

  return (
    <div style={{ minHeight:"100vh", background:T.bg, color:T.text, fontFamily:"sans-serif", display:"flex", flexDirection:"column" }}>
      {/* topbar */}
      <div style={{ background:T.surface, borderBottom:`1px solid ${T.border}`, padding:"0 20px",
        height:52, display:"flex", alignItems:"center", justifyContent:"space-between", flexShrink:0 }}>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <button onClick={onBack} style={{ background:"none", border:"none", color:T.muted, cursor:"pointer", fontSize:18 }}>←</button>
          <span style={{ fontWeight:900, color:T.accent }}>InmoCore</span>
          <span style={{ color:T.border }}>|</span>
          <span style={{ fontWeight:700, color:T.text, fontSize:15 }}>{dev.name}</span>
        </div>
        <div style={{ display:"flex", gap:8 }}>
          <Btn onClick={onExport} secondary sm>⬇ Exportar</Btn>
        </div>
      </div>

      <div style={{ display:"flex", flex:1, overflow:"hidden" }}>
        {/* sidebar */}
        <div style={{ width:190, background:T.surface, borderRight:`1px solid ${T.border}`,
          display:"flex", flexDirection:"column", padding:"12px 0", flexShrink:0, overflowY:"auto" }}>
          {DEV_VIEWS.map(navBtn)}
        </div>
        {/* content */}
        <div style={{ flex:1, overflowY:"auto", padding:24 }}>
          {view==="dashboard"  && <DashboardView  dev={dev} />}
          {view==="ventas"     && <VentasView      dev={dev} update={update} />}
          {view==="crm"        && <CRMView         dev={dev} update={update} />}
          {view==="finanzas"   && <FinanzasView    dev={dev} update={update} />}
          {view==="obra"       && <ObraView        dev={dev} update={update} />}
          {view==="inversores" && <InversoresView  dev={dev} update={update} />}
          {view==="propplan"   && <PropPlanView    dev={dev} update={update} />}
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════
//  DASHBOARD VIEW
// ══════════════════════════════════════════════════════════════════════════
function DashboardView({ dev }) {
  const units = dev.unidades||[];
  const vendidas   = units.filter(u=>u.status==="vendida").length;
  const reservadas = units.filter(u=>u.status==="reservada").length;
  const disponibles= units.filter(u=>u.status==="disponible").length;
  const recaudado  = units.filter(u=>u.status==="vendida").reduce((a,u)=>a+Number(u.price||0),0);
  const obra = dev.obra||[];
  const obraAvg = obra.length ? Math.round(obra.reduce((a,e)=>a+Number(e.pct),0)/obra.length) : 0;
  const cf = dev.cashflow||[];
  const totalI = cf.reduce((a,m)=>a+Number(m.ingresos||0),0);
  const totalE = cf.reduce((a,m)=>a+Object.values(m.cats||{}).reduce((s,v)=>s+Number(v||0),0),0);
  const inversores = dev.inversores||[];
  const totalInv = inversores.reduce((a,i)=>a+Number(i.aporte||0),0);

  const pie = [
    { name:"Vendidas",   value:vendidas,    color:T.success },
    { name:"Reservadas", value:reservadas,  color:T.warning },
    { name:"Disponibles",value:disponibles, color:T.accent  },
  ];

  // Alertas de obra
  const hoy = new Date();
  const alertas = obra.filter(e => {
    if (!e.fechaFin || e.pct>=100) return false;
    const diff = (new Date(e.fechaFin) - hoy) / 86400000;
    return diff < 14;
  });

  return (
    <div>
      <h2 style={{ margin:"0 0 20px", fontSize:20, color:T.text }}>🏠 Dashboard — {dev.name}</h2>
      {alertas.length > 0 && (
        <div style={{ background:`${T.danger}22`, border:`1px solid ${T.danger}`, borderRadius:10,
          padding:"12px 16px", marginBottom:16 }}>
          <p style={{ margin:"0 0 6px", color:T.danger, fontWeight:700, fontSize:13 }}>⚠️ Alertas de Obra</p>
          {alertas.map(e => <p key={e.id} style={{ margin:"2px 0", fontSize:12, color:T.text }}>
            • {e.etapa} — vence {e.fechaFin} ({e.pct}% completado)
          </p>)}
        </div>
      )}
      <div style={{ display:"flex", gap:12, flexWrap:"wrap", marginBottom:20 }}>
        <KPI label="Unidades" value={units.length||"—"} />
        <KPI label="Vendidas" value={vendidas||"—"} color={T.success} sub={units.length?`${Math.round(vendidas/units.length*100)}%`:""} />
        <KPI label="Reservadas" value={reservadas||"—"} color={T.warning} />
        <KPI label="Recaudado" value={recaudado?`$${(recaudado/1000).toFixed(0)}K`:"—"} color={T.success} />
        <KPI label="Capital Inversores" value={totalInv?`$${(totalInv/1000).toFixed(0)}K`:"—"} color={T.purple} />
        <KPI label="Avance Obra" value={obra.length?`${obraAvg}%`:"—"} color={T.warning} />
      </div>
      <div style={{ display:"flex", gap:16, flexWrap:"wrap", marginBottom:16 }}>
        <div style={{ flex:2, minWidth:260, background:T.card, border:`1px solid ${T.border}`, borderRadius:12, padding:16 }}>
          <p style={{ margin:"0 0 10px", fontWeight:700, color:T.text }}>Flujo de Caja</p>
          {cf.length > 0
            ? <ResponsiveContainer width="100%" height={170}>
                <BarChart data={cf}>
                  <XAxis dataKey="mes" tick={{fill:T.muted,fontSize:11}} axisLine={false} tickLine={false}/>
                  <YAxis hide />
                  <Tooltip contentStyle={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:8,color:T.text}} formatter={v=>`$${(v/1000).toFixed(1)}K`} />
                  <Bar dataKey="ingresos" fill={T.success} radius={4} name="Ingresos"/>
                  <Bar dataKey="totalEgr" fill={T.danger} radius={4} name="Egresos"/>
                </BarChart>
              </ResponsiveContainer>
            : <Empty icon="📊" msg="Cargá movimientos en Finanzas" />}
        </div>
        <div style={{ flex:1, minWidth:200, background:T.card, border:`1px solid ${T.border}`, borderRadius:12, padding:16 }}>
          <p style={{ margin:"0 0 10px", fontWeight:700, color:T.text }}>Estado Unidades</p>
          {units.length > 0
            ? <>
                <ResponsiveContainer width="100%" height={140}>
                  <PieChart>
                    <Pie data={pie} cx="50%" cy="50%" innerRadius={40} outerRadius={65} dataKey="value" paddingAngle={3}>
                      {pie.map((d,i)=><Cell key={i} fill={d.color}/>)}
                    </Pie>
                    <Tooltip contentStyle={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:8,color:T.text}}/>
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ display:"flex", justifyContent:"center", gap:10, flexWrap:"wrap" }}>
                  {pie.map(d=>(
                    <div key={d.name} style={{display:"flex",alignItems:"center",gap:4}}>
                      <div style={{width:8,height:8,borderRadius:"50%",background:d.color}}/>
                      <span style={{fontSize:10,color:T.muted}}>{d.name} ({d.value})</span>
                    </div>
                  ))}
                </div>
              </>
            : <Empty icon="🏢" msg="Sin unidades" />}
        </div>
      </div>
      {obra.length > 0 && (
        <div style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:12, padding:16 }}>
          <p style={{ margin:"0 0 12px", fontWeight:700, color:T.text }}>Avance de Obra — {obraAvg}%</p>
          {obra.map(e => (
            <div key={e.id} style={{ marginBottom:8 }}>
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}>
                <span style={{ fontSize:13, color:T.text }}>{e.etapa}</span>
                <span style={{ fontSize:13, fontWeight:700, color:e.pct>=100?T.success:e.pct>0?T.warning:T.muted }}>{e.pct}%</span>
              </div>
              <div style={{ background:T.border, borderRadius:99, height:7 }}>
                <div style={{ width:`${e.pct}%`, background:e.pct>=100?T.success:e.pct>0?T.warning:T.muted, borderRadius:99, height:7 }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════
//  VENTAS VIEW
// ══════════════════════════════════════════════════════════════════════════
function VentasView({ dev, update }) {
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ id:"", floor:"", type:"", m2:"", price:"", status:"disponible", buyer:"", signal:"" });
  const [filtro, setFiltro] = useState("todos");
  const f = k => v => setForm(p=>({...p,[k]:v}));
  const units = dev.unidades||[];
  const save = () => {
    if (!form.id || !form.price) return;
    update({ unidades:[...units, { ...form, uid:uid(), floor:Number(form.floor), m2:Number(form.m2), price:Number(form.price), signal:Number(form.signal) }] });
    setModal(false); setForm({ id:"", floor:"", type:"", m2:"", price:"", status:"disponible", buyer:"", signal:"" });
  };
  const del = uid => update({ unidades: units.filter(u=>u.uid!==uid) });
  const changeStatus = (uid, status) => update({ unidades: units.map(u=>u.uid===uid?{...u,status}:u) });
  const floors = [...new Set(units.map(u=>u.floor))].sort((a,b)=>a-b);
  const filtered = filtro==="todos" ? units : units.filter(u=>u.status===filtro);

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16, flexWrap:"wrap", gap:8 }}>
        <h2 style={{ margin:0, fontSize:20, color:T.text }}>💰 Mapa de Ventas</h2>
        <Btn onClick={()=>setModal(true)} sm>+ Nueva Unidad</Btn>
      </div>
      <div style={{ display:"flex", gap:8, marginBottom:16, flexWrap:"wrap" }}>
        {["todos","disponible","reservada","vendida"].map(f=>(
          <button key={f} onClick={()=>setFiltro(f)} style={{
            padding:"5px 14px", borderRadius:20, cursor:"pointer", fontSize:12, fontWeight:600,
            background:filtro===f?T.accent:T.surface, color:filtro===f?"#fff":T.muted,
            border:`1px solid ${filtro===f?T.accent:T.border}`,
          }}>{f.charAt(0).toUpperCase()+f.slice(1)}</button>
        ))}
      </div>
      {units.length===0
        ? <Empty icon="🏢" msg="Hacé click en '+ Nueva Unidad' para empezar." />
        : floors.map(floor=>(
            <div key={floor} style={{ marginBottom:16 }}>
              <p style={{ margin:"0 0 8px", fontSize:12, fontWeight:700, color:T.muted, textTransform:"uppercase" }}>Piso {floor}</p>
              <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
                {filtered.filter(u=>u.floor===floor).map(u=>(
                  <div key={u.uid} style={{ background:T.card, border:`2px solid ${statusCol(u.status)}`,
                    borderRadius:10, padding:"12px 14px", minWidth:160, flex:1 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:6 }}>
                      <span style={{ fontWeight:800, fontSize:15, color:T.text }}>Unidad {u.id}</span>
                      <Badge label={statusLbl(u.status)} color={statusCol(u.status)} />
                    </div>
                    <p style={{ margin:"2px 0", fontSize:12, color:T.muted }}>{u.type} · {u.m2} m²</p>
                    <p style={{ margin:"2px 0", fontSize:14, fontWeight:700, color:T.text }}>${Number(u.price).toLocaleString()}</p>
                    {u.buyer && <p style={{ margin:"3px 0 0", fontSize:12, color:T.muted }}>👤 {u.buyer}</p>}
                    <div style={{ display:"flex", gap:6, marginTop:8 }}>
                      <select value={u.status} onChange={e=>changeStatus(u.uid,e.target.value)}
                        style={{ flex:1, fontSize:11, padding:"3px 6px", borderRadius:6, border:`1px solid ${T.border}`, background:T.inputBg, color:T.text }}>
                        <option value="disponible">Disponible</option>
                        <option value="reservada">Reservada</option>
                        <option value="vendida">Vendida</option>
                      </select>
                      <button onClick={()=>del(u.uid)} style={{ background:"none", border:"none", color:T.danger, cursor:"pointer", fontSize:14 }}>✕</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
      {modal && (
        <Modal title="Nueva Unidad" onClose={()=>setModal(false)}>
          <Input label="ID / Nombre (ej: 2B)" value={form.id} onChange={f("id")} />
          <Input label="Piso" value={form.floor} onChange={f("floor")} type="number" />
          <Input label="Tipo (ej: 2amb, PH)" value={form.type} onChange={f("type")} />
          <Input label="Superficie (m²)" value={form.m2} onChange={f("m2")} type="number" />
          <Input label="Precio (USD)" value={form.price} onChange={f("price")} type="number" />
          <Select label="Estado" value={form.status} onChange={f("status")} options={[
            {value:"disponible",label:"Disponible"},{value:"reservada",label:"Reservada"},{value:"vendida",label:"Vendida"}
          ]} />
          <Input label="Comprador (opcional)" value={form.buyer} onChange={f("buyer")} />
          <Input label="Seña (USD)" value={form.signal} onChange={f("signal")} type="number" />
          <div style={{ display:"flex", gap:8, justifyContent:"flex-end", marginTop:8 }}>
            <Btn onClick={()=>setModal(false)} secondary>Cancelar</Btn>
            <Btn onClick={save}>Guardar</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════
//  CRM VIEW
// ══════════════════════════════════════════════════════════════════════════
function CRMView({ dev, update }) {
  const [modal, setModal] = useState(false);
  const [form, setForm]   = useState({ nombre:"", unidad:"", presupuesto:"", estado:"caliente", contacto:"", nota:"" });
  const f = k => v => setForm(p=>({...p,[k]:v}));
  const leads = dev.leads||[];
  const save = () => {
    if (!form.nombre) return;
    update({ leads:[...leads, { ...form, lid:uid(), fecha:new Date().toLocaleDateString("es-AR",{day:"2-digit",month:"2-digit"}) }] });
    setModal(false); setForm({ nombre:"", unidad:"", presupuesto:"", estado:"caliente", contacto:"", nota:"" });
  };
  const del = lid => update({ leads: leads.filter(l=>l.lid!==lid) });
  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16, flexWrap:"wrap", gap:8 }}>
        <h2 style={{ margin:0, fontSize:20, color:T.text }}>👥 CRM de Compradores</h2>
        <Btn onClick={()=>setModal(true)} sm>+ Nuevo Lead</Btn>
      </div>
      {leads.length===0
        ? <Empty icon="👤" msg="Sin leads. Hacé click en '+ Nuevo Lead'." />
        : <div style={{ display:"flex", gap:12, flexWrap:"wrap" }}>
            {leads.map(l=>(
              <div key={l.lid} style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:12, padding:16, flex:1, minWidth:220 }}>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:8 }}>
                  <span style={{ fontWeight:700, color:T.text }}>{l.nombre}</span>
                  <Badge label={`${l.estado==="caliente"?"🔥":l.estado==="tibio"?"🌡️":"❄️"} ${l.estado}`} color={leadCol(l.estado)} />
                </div>
                {l.unidad && <p style={{ margin:"3px 0", fontSize:13, color:T.muted }}>📍 Unidad {l.unidad}</p>}
                {l.presupuesto && <p style={{ margin:"3px 0", fontSize:13, color:T.muted }}>💵 ${Number(l.presupuesto).toLocaleString()}</p>}
                {l.contacto && <p style={{ margin:"3px 0", fontSize:13, color:T.muted }}>📞 {l.contacto}</p>}
                {l.nota && <p style={{ margin:"6px 0 0", fontSize:12, color:T.muted, fontStyle:"italic" }}>{l.nota}</p>}
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:8 }}>
                  <span style={{ fontSize:11, color:T.muted }}>📅 {l.fecha}</span>
                  <button onClick={()=>del(l.lid)} style={{ background:"none", border:"none", color:T.danger, cursor:"pointer" }}>✕</button>
                </div>
              </div>
            ))}
          </div>}
      {modal && (
        <Modal title="Nuevo Lead" onClose={()=>setModal(false)}>
          <Input label="Nombre" value={form.nombre} onChange={f("nombre")} />
          <Input label="Unidad de interés" value={form.unidad} onChange={f("unidad")} />
          <Input label="Presupuesto (USD)" value={form.presupuesto} onChange={f("presupuesto")} type="number" />
          <Select label="Estado" value={form.estado} onChange={f("estado")} options={[
            {value:"caliente",label:"🔥 Caliente"},{value:"tibio",label:"🌡️ Tibio"},{value:"frío",label:"❄️ Frío"}
          ]} />
          <Input label="Contacto" value={form.contacto} onChange={f("contacto")} />
          <Input label="Nota" value={form.nota} onChange={f("nota")} />
          <div style={{ display:"flex", gap:8, justifyContent:"flex-end", marginTop:8 }}>
            <Btn onClick={()=>setModal(false)} secondary>Cancelar</Btn>
            <Btn onClick={save}>Guardar</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════
//  FINANZAS VIEW — calendario + categorías
// ══════════════════════════════════════════════════════════════════════════
function FinanzasView({ dev, update }) {
  const [modal, setModal]   = useState(false);
  const [selMes, setSelMes] = useState(CUR_MONTH);
  const [selYear, setSelYear] = useState(String(CUR_YEAR));
  const [form, setForm]     = useState({ ingresos:"", cats:{} });
  const [sc, setSc]         = useState(0);
  const [cc, setCc]         = useState(0);
  const f = k => v => setForm(p=>({...p,[k]:v}));
  const cf = dev.cashflow||[];

  const openModal = (mes, year) => {
    const exist = cf.find(m=>m.mes===mes && m.year===year);
    setSelMes(mes); setSelYear(year);
    setForm({ ingresos: exist?.ingresos||"", cats: exist?.cats||{} });
    setModal(true);
  };

  const save = () => {
    const totalEgr = Object.values(form.cats).reduce((a,v)=>a+Number(v||0),0);
    const entry = { mes:selMes, year:selYear, ingresos:Number(form.ingresos||0), cats:{...form.cats}, totalEgr };
    const exists = cf.findIndex(m=>m.mes===selMes && m.year===String(selYear));
    const newCf = exists>=0 ? cf.map((m,i)=>i===exists?entry:m) : [...cf, entry];
    update({ cashflow: newCf });
    setModal(false);
  };

  const totalI = cf.reduce((a,m)=>a+Number(m.ingresos||0),0);
  const totalE = cf.reduce((a,m)=>a+Number(m.totalEgr||0),0);
  const ajI = totalI*(1-sc/100), ajE = totalE*(1+cc/100), res = ajI-ajE;

  // Calendar: show 12 months from current
  const months12 = MONTHS.map((m,i)=>({
    mes:m, year: i>=NOW.getMonth() ? CUR_YEAR : CUR_YEAR+1, idx:i
  }));

  const catTotals = {};
  GASTO_CATS.forEach(cat => {
    catTotals[cat] = cf.reduce((a,m)=>a+Number((m.cats||{})[cat]||0),0);
  });

  return (
    <div>
      <h2 style={{ margin:"0 0 20px", fontSize:20, color:T.text }}>📊 Finanzas</h2>
      <div style={{ display:"flex", gap:12, flexWrap:"wrap", marginBottom:20 }}>
        <KPI label="Ingresos Totales" value={totalI?`$${(totalI/1000).toFixed(1)}K`:"—"} color={T.success} />
        <KPI label="Egresos Totales" value={totalE?`$${(totalE/1000).toFixed(1)}K`:"—"} color={T.danger} />
        <KPI label="Resultado Neto" value={(totalI||totalE)?`$${((totalI-totalE)/1000).toFixed(1)}K`:"—"} color={T.accent} />
        <KPI label="Margen" value={totalI?`${Math.round((totalI-totalE)/totalI*100)}%`:"—"} color={T.purple} />
      </div>

      {/* Calendar grid */}
      <div style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:12, padding:16, marginBottom:16 }}>
        <p style={{ margin:"0 0 14px", fontWeight:700, color:T.text }}>📅 Calendario — hacé click en un mes para cargar movimientos</p>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(6,1fr)", gap:8 }}>
          {MONTHS.map((mes,idx) => {
            const year = idx>=NOW.getMonth() ? CUR_YEAR : CUR_YEAR+1;
            const entry = cf.find(m=>m.mes===mes && String(m.year)===String(year));
            const isCur = mes===CUR_MONTH && year===CUR_YEAR;
            return (
              <div key={mes} onClick={()=>openModal(mes,String(year))} style={{
                background: isCur ? `${T.accent}33` : entry ? `${T.success}18` : T.surface,
                border:`2px solid ${isCur?T.accent:entry?T.success:T.border}`,
                borderRadius:10, padding:"10px 8px", cursor:"pointer", textAlign:"center",
                transition:"all .2s",
              }}>
                <p style={{ margin:0, fontWeight:isCur?800:600, color:isCur?T.accent:T.text, fontSize:13 }}>
                  {mes} {year!==CUR_YEAR?year:""}
                </p>
                {entry
                  ? <>
                      <p style={{ margin:"4px 0 0", fontSize:11, color:T.success }}>+${(entry.ingresos/1000).toFixed(0)}K</p>
                      <p style={{ margin:"1px 0 0", fontSize:11, color:T.danger }}>-${(entry.totalEgr/1000).toFixed(0)}K</p>
                    </>
                  : <p style={{ margin:"4px 0 0", fontSize:11, color:T.muted }}>Sin datos</p>}
                {isCur && <p style={{ margin:"3px 0 0", fontSize:9, color:T.accent, fontWeight:700 }}>MES ACTUAL</p>}
              </div>
            );
          })}
        </div>
      </div>

      {/* Categorías breakdown */}
      {Object.values(catTotals).some(v=>v>0) && (
        <div style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:12, padding:16, marginBottom:16 }}>
          <p style={{ margin:"0 0 12px", fontWeight:700, color:T.text }}>Egresos por Categoría</p>
          <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
            {GASTO_CATS.map(cat=>(
              <div key={cat} style={{ flex:1, minWidth:120, background:T.bg, borderRadius:8, padding:"10px 14px",
                borderLeft:`3px solid ${T.danger}` }}>
                <p style={{ margin:"0 0 4px", fontSize:11, color:T.muted }}>{cat}</p>
                <p style={{ margin:0, fontSize:18, fontWeight:800, color:T.text }}>
                  {catTotals[cat]?`$${(catTotals[cat]/1000).toFixed(1)}K`:"—"}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Simulador */}
      <div style={{ background:T.card, border:`2px solid ${T.purple}`, borderRadius:12, padding:16 }}>
        <p style={{ margin:"0 0 14px", fontWeight:700, color:T.purple }}>🔮 Simulador de Escenarios</p>
        <div style={{ display:"flex", gap:20, flexWrap:"wrap", marginBottom:16 }}>
          <div style={{ flex:1, minWidth:180 }}>
            <label style={{ fontSize:12, color:T.muted, display:"block", marginBottom:6 }}>Caída en ventas (%)</label>
            <input type="range" min={0} max={40} value={sc} onChange={e=>setSc(+e.target.value)} style={{ width:"100%", accentColor:T.accent }} />
            <span style={{ fontSize:13, color:T.text, fontWeight:700 }}>{sc}%</span>
          </div>
          <div style={{ flex:1, minWidth:180 }}>
            <label style={{ fontSize:12, color:T.muted, display:"block", marginBottom:6 }}>Aumento de costos (%)</label>
            <input type="range" min={0} max={40} value={cc} onChange={e=>setCc(+e.target.value)} style={{ width:"100%", accentColor:T.danger }} />
            <span style={{ fontSize:13, color:T.text, fontWeight:700 }}>{cc}%</span>
          </div>
        </div>
        <div style={{ background:res>=0?`${T.success}22`:`${T.danger}22`, border:`1px solid ${res>=0?T.success:T.danger}`,
          borderRadius:8, padding:12, textAlign:"center" }}>
          <p style={{ margin:0, fontSize:12, color:T.muted }}>Resultado proyectado ajustado</p>
          <p style={{ margin:"4px 0 0", fontSize:26, fontWeight:800, color:res>=0?T.success:T.danger }}>
            {(totalI||totalE)?`${res>=0?"+":""}$${(res/1000).toFixed(1)}K`:"—"}
          </p>
          <p style={{ margin:"3px 0 0", fontSize:12, color:T.muted }}>
            {(totalI||totalE)?(res>=0?"✅ Viable":"⚠️ En riesgo"):"Cargá datos para simular"}
          </p>
        </div>
      </div>

      {modal && (
        <Modal title={`${selMes} ${selYear} — Movimientos`} onClose={()=>setModal(false)}>
          <Input label="Ingresos (USD)" value={form.ingresos} onChange={f("ingresos")} type="number" />
          <p style={{ margin:"0 0 8px", fontSize:12, color:T.muted, fontWeight:700 }}>Egresos por categoría:</p>
          {GASTO_CATS.map(cat=>(
            <Input key={cat} label={cat} value={form.cats[cat]||""} type="number"
              onChange={v=>setForm(p=>({...p,cats:{...p.cats,[cat]:v}}))} />
          ))}
          <div style={{ display:"flex", gap:8, justifyContent:"flex-end", marginTop:8 }}>
            <Btn onClick={()=>setModal(false)} secondary>Cancelar</Btn>
            <Btn onClick={save}>Guardar</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════
//  OBRA VIEW
// ══════════════════════════════════════════════════════════════════════════
function ObraView({ dev, update }) {
  const [modal, setModal]     = useState(false);
  const [detModal, setDetModal] = useState(null); // etapa seleccionada
  const [form, setForm]       = useState({ etapa:"", pct:"0", responsable:"", fechaFin:"", notas:"", fotos:[] });
  const f = k => v => setForm(p=>({...p,[k]:v}));
  const obra = dev.obra||[];
  const hoy = new Date();

  const save = () => {
    if (!form.etapa) return;
    update({ obra:[...obra, { ...form, oid:uid(), pct:Number(form.pct), historial:[
      { fecha:new Date().toLocaleDateString("es-AR"), pct:Number(form.pct), nota:"Etapa creada", fotos:form.fotos }
    ]}] });
    setModal(false); setForm({ etapa:"", pct:"0", responsable:"", fechaFin:"", notas:"", fotos:[] });
  };

  const addUpdate = (oid, nuevoPct, nota, fotos) => {
    update({ obra: obra.map(e => e.oid===oid ? {
      ...e, pct:Number(nuevoPct),
      historial:[...(e.historial||[]), {
        fecha:new Date().toLocaleDateString("es-AR"), pct:Number(nuevoPct), nota, fotos
      }]
    } : e) });
  };

  const del = oid => update({ obra: obra.filter(e=>e.oid!==oid) });
  const avg = obra.length ? Math.round(obra.reduce((a,e)=>a+Number(e.pct),0)/obra.length) : 0;

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16, flexWrap:"wrap", gap:8 }}>
        <h2 style={{ margin:0, fontSize:20, color:T.text }}>🏗️ Seguimiento de Obra</h2>
        <Btn onClick={()=>setModal(true)} sm>+ Nueva Etapa</Btn>
      </div>
      <div style={{ display:"flex", gap:12, flexWrap:"wrap", marginBottom:20 }}>
        <KPI label="Etapas" value={obra.length||"—"} />
        <KPI label="Completas" value={obra.filter(e=>e.pct>=100).length||"—"} color={T.success} />
        <KPI label="Avance General" value={obra.length?`${avg}%`:"—"} color={T.accent} />
      </div>
      {obra.length===0
        ? <Empty icon="🏗️" msg="Sin etapas. Hacé click en '+ Nueva Etapa'." />
        : obra.map(e => {
            const diffDays = e.fechaFin ? (new Date(e.fechaFin)-hoy)/86400000 : null;
            const isAlert  = diffDays!==null && diffDays<14 && e.pct<100;
            return (
              <div key={e.oid} style={{ background:T.card, border:`1px solid ${isAlert?T.danger:e.pct>=100?T.success:e.pct>0?T.warning:T.border}`,
                borderRadius:12, padding:16, marginBottom:12 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", flexWrap:"wrap", gap:8, marginBottom:10 }}>
                  <div>
                    <span style={{ fontWeight:700, color:T.text, fontSize:15 }}>{e.etapa}</span>
                    {isAlert && <span style={{ marginLeft:8, fontSize:11, color:T.danger }}>⚠️ Próximo a vencer</span>}
                    <div style={{ display:"flex", gap:8, marginTop:4, flexWrap:"wrap" }}>
                      {e.responsable && <Badge label={`👤 ${e.responsable}`} color={T.muted} />}
                      {e.fechaFin && <Badge label={`📅 ${e.fechaFin}`} color={isAlert?T.danger:T.muted} />}
                    </div>
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <span style={{ fontSize:22, fontWeight:800, color:e.pct>=100?T.success:e.pct>0?T.warning:T.muted }}>{e.pct}%</span>
                    <Btn onClick={()=>setDetModal(e)} sm>Ver detalles</Btn>
                    <button onClick={()=>del(e.oid)} style={{ background:"none", border:"none", color:T.danger, cursor:"pointer" }}>✕</button>
                  </div>
                </div>
                <div style={{ background:T.border, borderRadius:99, height:10 }}>
                  <div style={{ width:`${e.pct}%`, background:e.pct>=100?T.success:e.pct>0?T.warning:T.muted, borderRadius:99, height:10, transition:"width .4s" }} />
                </div>
                {(e.fotos||[]).length>0 && (
                  <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginTop:10 }}>
                    {(e.fotos||[]).map((img,i)=>
                      <img key={i} src={img.src} style={{ width:72, height:54, objectFit:"cover", borderRadius:6, border:`1px solid ${T.border}` }} />
                    )}
                  </div>
                )}
              </div>
            );
          })}

      {/* Modal nueva etapa */}
      {modal && (
        <Modal title="Nueva Etapa" onClose={()=>setModal(false)}>
          <Input label="Nombre de la etapa" value={form.etapa} onChange={f("etapa")} placeholder="Ej: Fundaciones" />
          <Input label="Avance inicial (%)" value={form.pct} onChange={f("pct")} type="number" />
          <Input label="Responsable" value={form.responsable} onChange={f("responsable")} />
          <Input label="Fecha estimada de fin" value={form.fechaFin} onChange={f("fechaFin")} type="date" />
          <Input label="Notas" value={form.notas} onChange={f("notas")} textarea />
          <ImgUpload label="Fotos" value={form.fotos} onChange={v=>setForm(p=>({...p,fotos:v}))} multiple />
          <div style={{ display:"flex", gap:8, justifyContent:"flex-end", marginTop:8 }}>
            <Btn onClick={()=>setModal(false)} secondary>Cancelar</Btn>
            <Btn onClick={save}>Guardar</Btn>
          </div>
        </Modal>
      )}

      {/* Modal detalle etapa + historial */}
      {detModal && (
        <ObraDetalle etapa={detModal} onClose={()=>setDetModal(null)} onUpdate={(oid,pct,nota,fotos)=>{addUpdate(oid,pct,nota,fotos);setDetModal(null)}} />
      )}
    </div>
  );
}

function ObraDetalle({ etapa, onClose, onUpdate }) {
  const [pct, setPct]   = useState(String(etapa.pct));
  const [nota, setNota] = useState("");
  const [fotos, setFotos] = useState([]);
  return (
    <Modal title={`${etapa.etapa} — Historial`} onClose={onClose} wide>
      <div style={{ marginBottom:16 }}>
        <p style={{ margin:"0 0 10px", fontWeight:700, color:T.text }}>📋 Historial de actualizaciones</p>
        {(etapa.historial||[]).length===0
          ? <p style={{ color:T.muted, fontSize:13 }}>Sin actualizaciones</p>
          : [...(etapa.historial||[])].reverse().map((h,i)=>(
              <div key={i} style={{ background:T.bg, borderRadius:8, padding:12, marginBottom:8, borderLeft:`3px solid ${T.accent}` }}>
                <div style={{ display:"flex", justifyContent:"space-between" }}>
                  <span style={{ fontSize:13, color:T.text, fontWeight:600 }}>{h.nota||"Actualización"}</span>
                  <span style={{ fontSize:12, color:T.muted }}>{h.fecha} · {h.pct}%</span>
                </div>
                {(h.fotos||[]).length>0 && (
                  <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginTop:8 }}>
                    {h.fotos.map((img,j)=>
                      <img key={j} src={img.src} style={{ width:64, height:48, objectFit:"cover", borderRadius:6 }} />
                    )}
                  </div>
                )}
              </div>
            ))}
      </div>
      <div style={{ borderTop:`1px solid ${T.border}`, paddingTop:16 }}>
        <p style={{ margin:"0 0 10px", fontWeight:700, color:T.text }}>➕ Nueva actualización</p>
        <Input label="Nuevo % de avance" value={pct} onChange={setPct} type="number" />
        <Input label="Nota / descripción" value={nota} onChange={setNota} textarea rows={2} />
        <ImgUpload label="Fotos de avance" value={fotos} onChange={setFotos} multiple />
        <div style={{ display:"flex", gap:8, justifyContent:"flex-end", marginTop:8 }}>
          <Btn onClick={onClose} secondary>Cerrar</Btn>
          <Btn onClick={()=>onUpdate(etapa.oid,pct,nota,fotos)}>Guardar actualización</Btn>
        </div>
      </div>
    </Modal>
  );
}

// ══════════════════════════════════════════════════════════════════════════
//  INVERSORES VIEW
// ══════════════════════════════════════════════════════════════════════════
function InversoresView({ dev, update }) {
  const [modal, setModal] = useState(false);
  const [form, setForm]   = useState({ nombre:"", aporte:"", participacion:"", retorno:"" });
  const f = k => v => setForm(p=>({...p,[k]:v}));
  const inversores = dev.inversores||[];
  const save = () => {
    if (!form.nombre||!form.aporte) return;
    update({ inversores:[...inversores, { ...form, iid:uid(), aporte:Number(form.aporte), participacion:Number(form.participacion), retorno:Number(form.retorno) }] });
    setModal(false); setForm({ nombre:"", aporte:"", participacion:"", retorno:"" });
  };
  const del = iid => update({ inversores: inversores.filter(i=>i.iid!==iid) });
  const totalA = inversores.reduce((a,i)=>a+i.aporte,0);
  const totalR = inversores.reduce((a,i)=>a+i.retorno,0);
  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16, flexWrap:"wrap", gap:8 }}>
        <h2 style={{ margin:0, fontSize:20, color:T.text }}>🤝 Gestión de Inversores</h2>
        <Btn onClick={()=>setModal(true)} sm>+ Nuevo Inversor</Btn>
      </div>
      <div style={{ display:"flex", gap:12, flexWrap:"wrap", marginBottom:20 }}>
        <KPI label="Capital Total" value={totalA?`$${(totalA/1000).toFixed(0)}K`:"—"} color={T.accent} />
        <KPI label="Inversores" value={inversores.length||"—"} />
        <KPI label="Retornos Proyectados" value={totalR?`$${(totalR/1000).toFixed(0)}K`:"—"} color={T.success} />
      </div>
      {inversores.length===0
        ? <Empty icon="🤝" msg="Sin inversores. Hacé click en '+ Nuevo Inversor'." />
        : inversores.map(inv=>(
            <div key={inv.iid} style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:12, padding:16, marginBottom:12 }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", flexWrap:"wrap", gap:8 }}>
                <div>
                  <p style={{ margin:0, fontWeight:700, fontSize:15, color:T.text }}>{inv.nombre}</p>
                  <p style={{ margin:"3px 0 0", fontSize:13, color:T.muted }}>Participación: <strong style={{ color:T.accent }}>{inv.participacion}%</strong></p>
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                  <div style={{ textAlign:"right" }}>
                    <p style={{ margin:0, fontSize:12, color:T.muted }}>Aporte</p>
                    <p style={{ margin:0, fontSize:18, fontWeight:800, color:T.text }}>${Number(inv.aporte).toLocaleString()}</p>
                  </div>
                  <button onClick={()=>del(inv.iid)} style={{ background:"none", border:"none", color:T.danger, cursor:"pointer" }}>✕</button>
                </div>
              </div>
              {inv.retorno>0 && (
                <div style={{ marginTop:10, background:T.bg, borderRadius:8, padding:10, display:"flex", justifyContent:"space-between" }}>
                  <span style={{ fontSize:13, color:T.muted }}>Retorno proyectado</span>
                  <span style={{ fontSize:15, fontWeight:700, color:T.success }}>+${Number(inv.retorno).toLocaleString()}</span>
                </div>
              )}
              {inv.participacion>0 && (
                <div style={{ marginTop:8, background:T.border, borderRadius:99, height:6 }}>
                  <div style={{ width:`${Math.min(inv.participacion,100)}%`, background:T.accent, borderRadius:99, height:6 }} />
                </div>
              )}
            </div>
          ))}
      {modal && (
        <Modal title="Nuevo Inversor" onClose={()=>setModal(false)}>
          <Input label="Nombre" value={form.nombre} onChange={f("nombre")} />
          <Input label="Aporte (USD)" value={form.aporte} onChange={f("aporte")} type="number" />
          <Input label="Participación (%)" value={form.participacion} onChange={f("participacion")} type="number" />
          <Input label="Retorno proyectado (USD)" value={form.retorno} onChange={f("retorno")} type="number" />
          <div style={{ display:"flex", gap:8, justifyContent:"flex-end", marginTop:8 }}>
            <Btn onClick={()=>setModal(false)} secondary>Cancelar</Btn>
            <Btn onClick={save}>Guardar</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════
//  PROPPLAN VIEW — admin del masterplan interactivo
// ══════════════════════════════════════════════════════════════════════════
function PropPlanView({ dev, update }) {
  const [tab, setTab]     = useState("renders");
  const [preview, setPreview] = useState(false);
  const pp = dev.propplan || { renders:[], plantas:[], planos:[], virtual:[], polys:{} };
  const upPP = patch => update({ propplan:{ ...pp, ...patch } });

  const tabs = [
    { id:"renders", label:"🖼️ Renders" },
    { id:"plantas", label:"📐 Plantas" },
    { id:"planos",  label:"📄 Planos"  },
    { id:"virtual", label:"🔭 Tour 360°"},
    { id:"poligonos",label:"⬡ Polígonos"},
  ];

  if (preview) return <PropPlanViewer dev={dev} onClose={()=>setPreview(false)} />;

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16, flexWrap:"wrap", gap:8 }}>
        <h2 style={{ margin:0, fontSize:20, color:T.text }}>🗺️ PropPlan — Masterplan Interactivo</h2>
        <Btn onClick={()=>setPreview(true)} color={T.gold}>👁 Vista del Proyecto (Lead)</Btn>
      </div>
      <div style={{ display:"flex", gap:6, marginBottom:20, flexWrap:"wrap" }}>
        {tabs.map(t=>(
          <button key={t.id} onClick={()=>setTab(t.id)} style={{
            padding:"6px 14px", borderRadius:20, cursor:"pointer", fontSize:13, fontWeight:600,
            background:tab===t.id?T.accent:T.surface, color:tab===t.id?"#fff":T.muted,
            border:`1px solid ${tab===t.id?T.accent:T.border}`,
          }}>{t.label}</button>
        ))}
      </div>
      {tab==="renders"   && <PPRenders pp={pp} upPP={upPP} />}
      {tab==="plantas"   && <PPPlantas pp={pp} upPP={upPP} />}
      {tab==="planos"    && <PPPlanos  pp={pp} upPP={upPP} />}
      {tab==="virtual"   && <PPVirtual pp={pp} upPP={upPP} />}
      {tab==="poligonos" && <PPPoligonos pp={pp} upPP={upPP} dev={dev} />}
    </div>
  );
}

function PPRenders({ pp, upPP }) {
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ nombre:"", imgs:[] });
  const save = () => {
    if (!form.nombre||!form.imgs.length) return;
    upPP({ renders:[...pp.renders, { rid:uid(), nombre:form.nombre, imgs:form.imgs }] });
    setModal(false); setForm({ nombre:"", imgs:[] });
  };
  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:12 }}>
        <span style={{ color:T.muted, fontSize:13 }}>Renders del proyecto</span>
        <Btn onClick={()=>setModal(true)} sm>+ Agregar</Btn>
      </div>
      {pp.renders.length===0 ? <Empty icon="🖼️" msg="Sin renders cargados" /> :
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:12 }}>
          {pp.renders.map(r=>(
            <div key={r.rid} style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:10, overflow:"hidden" }}>
              <img src={r.imgs[0]?.src} style={{ width:"100%", height:130, objectFit:"cover" }} />
              <div style={{ padding:"10px 12px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <span style={{ fontSize:13, color:T.text }}>{r.nombre}</span>
                <button onClick={()=>upPP({ renders:pp.renders.filter(x=>x.rid!==r.rid) })}
                  style={{ background:"none", border:"none", color:T.danger, cursor:"pointer" }}>✕</button>
              </div>
            </div>
          ))}
        </div>}
      {modal && (
        <Modal title="Agregar Render" onClose={()=>setModal(false)}>
          <Input label="Nombre" value={form.nombre} onChange={v=>setForm(p=>({...p,nombre:v}))} />
          <ImgUpload label="Imágenes" value={form.imgs} onChange={v=>setForm(p=>({...p,imgs:v}))} multiple />
          <div style={{ display:"flex", gap:8, justifyContent:"flex-end", marginTop:8 }}>
            <Btn onClick={()=>setModal(false)} secondary>Cancelar</Btn>
            <Btn onClick={save}>Guardar</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

function PPPlantas({ pp, upPP }) {
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ nombre:"", img:null });
  const save = () => {
    if (!form.nombre||!form.img) return;
    const pid = uid();
    upPP({ plantas:[...pp.plantas, { pid, nombre:form.nombre, img:form.img }], polys:{...pp.polys,[pid]:[] } });
    setModal(false); setForm({ nombre:"", img:null });
  };
  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:12 }}>
        <span style={{ color:T.muted, fontSize:13 }}>Plantas del proyecto (PB, P1, P2...)</span>
        <Btn onClick={()=>setModal(true)} sm>+ Agregar</Btn>
      </div>
      {pp.plantas.length===0 ? <Empty icon="📐" msg="Sin plantas cargadas" /> :
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:12 }}>
          {pp.plantas.map(p=>(
            <div key={p.pid} style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:10, overflow:"hidden" }}>
              <img src={p.img?.src} style={{ width:"100%", height:130, objectFit:"cover" }} />
              <div style={{ padding:"10px 12px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <span style={{ fontSize:13, color:T.text }}>{p.nombre}</span>
                <button onClick={()=>upPP({ plantas:pp.plantas.filter(x=>x.pid!==p.pid) })}
                  style={{ background:"none", border:"none", color:T.danger, cursor:"pointer" }}>✕</button>
              </div>
            </div>
          ))}
        </div>}
      {modal && (
        <Modal title="Agregar Planta" onClose={()=>setModal(false)}>
          <Input label="Nombre (ej: PB, P1)" value={form.nombre} onChange={v=>setForm(p=>({...p,nombre:v}))} />
          <ImgUpload label="Imagen de la planta" value={form.img} onChange={v=>setForm(p=>({...p,img:v}))} />
          <div style={{ display:"flex", gap:8, justifyContent:"flex-end", marginTop:8 }}>
            <Btn onClick={()=>setModal(false)} secondary>Cancelar</Btn>
            <Btn onClick={save}>Guardar</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

function PPPlanos({ pp, upPP }) {
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ nombre:"", imgs:[] });
  const save = () => {
    if (!form.nombre||!form.imgs.length) return;
    upPP({ planos:[...pp.planos, { plid:uid(), nombre:form.nombre, imgs:form.imgs }] });
    setModal(false); setForm({ nombre:"", imgs:[] });
  };
  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:12 }}>
        <span style={{ color:T.muted, fontSize:13 }}>Planos generales y por planta</span>
        <Btn onClick={()=>setModal(true)} sm>+ Agregar</Btn>
      </div>
      {pp.planos.length===0 ? <Empty icon="📄" msg="Sin planos cargados" /> :
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(180px,1fr))", gap:10 }}>
          {pp.planos.map(p=>(
            <div key={p.plid} style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:10, overflow:"hidden" }}>
              <img src={p.imgs[0]?.src} style={{ width:"100%", height:110, objectFit:"cover" }} />
              <div style={{ padding:"8px 12px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <span style={{ fontSize:12, color:T.text }}>{p.nombre}</span>
                <button onClick={()=>upPP({ planos:pp.planos.filter(x=>x.plid!==p.plid) })}
                  style={{ background:"none", border:"none", color:T.danger, cursor:"pointer" }}>✕</button>
              </div>
            </div>
          ))}
        </div>}
      {modal && (
        <Modal title="Agregar Plano" onClose={()=>setModal(false)}>
          <Input label="Nombre" value={form.nombre} onChange={v=>setForm(p=>({...p,nombre:v}))} />
          <ImgUpload label="Imágenes" value={form.imgs} onChange={v=>setForm(p=>({...p,imgs:v}))} multiple />
          <div style={{ display:"flex", gap:8, justifyContent:"flex-end", marginTop:8 }}>
            <Btn onClick={()=>setModal(false)} secondary>Cancelar</Btn>
            <Btn onClick={save}>Guardar</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

function PPVirtual({ pp, upPP }) {
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ nombre:"", img:null });
  const save = () => {
    if (!form.nombre||!form.img) return;
    upPP({ virtual:[...pp.virtual, { vid:uid(), nombre:form.nombre, img:form.img }] });
    setModal(false); setForm({ nombre:"", img:null });
  };
  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:12 }}>
        <span style={{ color:T.muted, fontSize:13 }}>Escenas panorámicas 360°</span>
        <Btn onClick={()=>setModal(true)} sm>+ Agregar</Btn>
      </div>
      {pp.virtual.length===0 ? <Empty icon="🔭" msg="Sin escenas 360°" /> :
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:12 }}>
          {pp.virtual.map(v=>(
            <div key={v.vid} style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:10, overflow:"hidden" }}>
              <img src={v.img?.src} style={{ width:"100%", height:130, objectFit:"cover" }} />
              <div style={{ padding:"10px 12px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <span style={{ fontSize:13, color:T.text }}>🔭 {v.nombre}</span>
                <button onClick={()=>upPP({ virtual:pp.virtual.filter(x=>x.vid!==v.vid) })}
                  style={{ background:"none", border:"none", color:T.danger, cursor:"pointer" }}>✕</button>
              </div>
            </div>
          ))}
        </div>}
      {modal && (
        <Modal title="Agregar Escena 360°" onClose={()=>setModal(false)}>
          <Input label="Nombre" value={form.nombre} onChange={v=>setForm(p=>({...p,nombre:v}))} />
          <ImgUpload label="Imagen panorámica (equirectangular)" value={form.img} onChange={v=>setForm(p=>({...p,img:v}))} />
          <div style={{ display:"flex", gap:8, justifyContent:"flex-end", marginTop:8 }}>
            <Btn onClick={()=>setModal(false)} secondary>Cancelar</Btn>
            <Btn onClick={save}>Guardar</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ── POLÍGONOS EDITOR ────────────────────────────────────────────────────────
function PPPoligonos({ pp, upPP, dev }) {
  const [selPlanta, setSelPlanta] = useState("");
  const [drawing, setDrawing]     = useState(false);
  const [pts, setPts]             = useState([]);
  const [assignModal, setAssignModal] = useState(null);
  const [editPolyId, setEditPolyId]   = useState(null);
  const canvasRef = useRef(null);
  const imgRef    = useRef(null);
  const mouseRef  = useRef({ x:-1, y:-1 });

  const planta = pp.plantas.find(p=>p.pid===selPlanta);
  const polys  = (pp.polys||{})[selPlanta]||[];
  const units  = (dev.unidades||[]).filter(u=>true); // all units available

  const dcol = d => ({vendida:T.success,reservada:T.warning,disponible:T.accent}[d]||T.muted);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // saved polys
    polys.forEach(poly => {
      const unit = units.find(u=>u.uid===poly.unitId);
      const col  = dcol(unit?.status||"disponible");
      const pxPts = poly.points.map(p=>({ x:p.x*W, y:p.y*H }));
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pxPts[0].x, pxPts[0].y);
      pxPts.slice(1).forEach(p=>ctx.lineTo(p.x,p.y));
      ctx.closePath();
      ctx.fillStyle = col; ctx.globalAlpha = 0.25; ctx.fill();
      ctx.globalAlpha = 1; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
      if (unit) {
        const cx = pxPts.reduce((s,p)=>s+p.x,0)/pxPts.length;
        const cy = pxPts.reduce((s,p)=>s+p.y,0)/pxPts.length;
        ctx.fillStyle="#fff"; ctx.font="bold 11px sans-serif";
        ctx.textAlign="center"; ctx.textBaseline="middle";
        ctx.shadowColor="rgba(0,0,0,.8)"; ctx.shadowBlur=4;
        ctx.fillText(unit.id||"",cx,cy);
        ctx.restore();
      } else ctx.restore();
    });

    // in-progress
    if (pts.length > 0) {
      const pxPts = pts.map(p=>({ x:p.x*W, y:p.y*H }));
      ctx.save();
      ctx.strokeStyle = T.gold; ctx.lineWidth = 1.5;
      ctx.setLineDash([5,3]);
      ctx.beginPath(); ctx.moveTo(pxPts[0].x,pxPts[0].y);
      pxPts.slice(1).forEach(p=>ctx.lineTo(p.x,p.y));
      if (mouseRef.current.x>=0) ctx.lineTo(mouseRef.current.x,mouseRef.current.y);
      ctx.stroke();
      if (pts.length>=3) {
        ctx.beginPath(); ctx.moveTo(pxPts[0].x,pxPts[0].y);
        pxPts.forEach(p=>ctx.lineTo(p.x,p.y)); ctx.closePath();
        ctx.fillStyle=T.gold; ctx.globalAlpha=0.15; ctx.fill();
      }
      ctx.globalAlpha=1;
      pxPts.forEach((p,i)=>{ ctx.beginPath(); ctx.arc(p.x,p.y,5,0,Math.PI*2); ctx.fillStyle=i===0?T.gold:"#fff"; ctx.fill(); });
      ctx.restore();
    }
  }, [polys, pts, units]);

  useEffect(() => { redraw(); }, [redraw]);

  const setupCanvas = () => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas||!img) return;
    canvas.width = img.offsetWidth;
    canvas.height = img.offsetHeight;
    redraw();
  };

  const handleClick = e => {
    const canvas = canvasRef.current;
    const r = canvas.getBoundingClientRect();
    const sx = canvas.width/r.width, sy = canvas.height/r.height;
    const mx = (e.clientX-r.left)*sx, my = (e.clientY-r.top)*sy;
    const W = canvas.width, H = canvas.height;
    if (drawing) {
      setPts(p=>[...p,{ x:mx/W, y:my/H }]);
    } else {
      // hit test
      for (let i=polys.length-1;i>=0;i--) {
        const pxPts = polys[i].points.map(p=>({ x:p.x*W, y:p.y*H }));
        if (pip(mx,my,pxPts)) { setEditPolyId(polys[i].id); setAssignModal("edit"); return; }
      }
    }
  };

  const pip = (px,py,pts) => {
    let inside=false;
    for(let i=0,j=pts.length-1;i<pts.length;j=i++){
      const {x:xi,y:yi}=pts[i],{x:xj,y:yj}=pts[j];
      if(((yi>py)!==(yj>py))&&(px<(xj-xi)*(py-yi)/(yj-yi)+xi))inside=!inside;
    }
    return inside;
  };

  const closePoly = () => {
    if (pts.length<3) return;
    setAssignModal("new"); setDrawing(false);
  };

  const assignPoly = unitId => {
    if (assignModal==="new") {
      const newPolys = [...polys, { id:uid(), points:[...pts], unitId }];
      upPP({ polys:{ ...(pp.polys||{}), [selPlanta]:newPolys } });
    } else {
      const newPolys = polys.map(p=>p.id===editPolyId?{...p,unitId}:p);
      upPP({ polys:{ ...(pp.polys||{}), [selPlanta]:newPolys } });
    }
    setPts([]); setAssignModal(null); setEditPolyId(null);
  };

  const deletePoly = () => {
    upPP({ polys:{ ...(pp.polys||{}), [selPlanta]:polys.filter(p=>p.id!==editPolyId) } });
    setAssignModal(null); setEditPolyId(null);
  };

  return (
    <div>
      <div style={{ display:"flex", gap:10, alignItems:"center", marginBottom:16, flexWrap:"wrap" }}>
        <select value={selPlanta} onChange={e=>{ setSelPlanta(e.target.value); setDrawing(false); setPts([]); }}
          style={{ padding:"7px 12px", borderRadius:8, border:`1px solid ${T.border}`, background:T.inputBg, color:T.text, fontSize:14 }}>
          <option value="">— Elegí una planta —</option>
          {pp.plantas.map(p=><option key={p.pid} value={p.pid}>{p.nombre}</option>)}
        </select>
        {selPlanta && !drawing && <Btn onClick={()=>setDrawing(true)} sm color={T.gold}>✏️ Dibujar polígono</Btn>}
        {drawing && <>
          <Btn onClick={()=>setPts(p=>p.slice(0,-1))} sm secondary>↩ Deshacer</Btn>
          {pts.length>=3 && <Btn onClick={closePoly} sm color={T.success}>✓ Cerrar</Btn>}
          <Btn onClick={()=>{ setDrawing(false); setPts([]); }} sm danger>✕ Cancelar</Btn>
        </>}
      </div>
      {drawing && <p style={{ color:T.warning, fontSize:12, marginBottom:8 }}>Hacé click para agregar puntos · mínimo 3 · luego "✓ Cerrar"</p>}
      {!selPlanta
        ? <Empty icon="📐" msg="Seleccioná una planta para editar polígonos" />
        : !planta
          ? <Empty icon="❌" msg="Planta no encontrada" />
          : <div style={{ position:"relative", borderRadius:10, overflow:"hidden", border:`1px solid ${T.border}` }}>
              <img ref={imgRef} src={planta.img?.src} onLoad={setupCanvas}
                style={{ width:"100%", display:"block", pointerEvents:"none" }} />
              <canvas ref={canvasRef} onClick={handleClick}
                onMouseMove={e=>{ const r=canvasRef.current?.getBoundingClientRect(); if(!r)return; const sx=canvasRef.current.width/r.width,sy=canvasRef.current.height/r.height; mouseRef.current={ x:(e.clientX-r.left)*sx, y:(e.clientY-r.top)*sy }; if(drawing)redraw(); }}
                onMouseLeave={()=>{ mouseRef.current={x:-1,y:-1}; if(drawing)redraw(); }}
                style={{ position:"absolute",top:0,left:0,width:"100%",height:"100%",cursor:drawing?"crosshair":"default" }} />
            </div>}

      {assignModal && (
        <Modal title="Asignar unidad al polígono" onClose={()=>{ setAssignModal(null); setPts([]); }}>
          <p style={{ color:T.muted, fontSize:13, marginBottom:12 }}>¿Qué unidad representa este polígono?</p>
          <div style={{ maxHeight:300, overflowY:"auto" }}>
            {units.length===0
              ? <p style={{ color:T.muted }}>Sin unidades. Agregá desde Ventas.</p>
              : units.map(u=>(
                  <div key={u.uid} onClick={()=>assignPoly(u.uid)} style={{ display:"flex", alignItems:"center", gap:10,
                    padding:"9px 12px", borderRadius:8, cursor:"pointer", border:`1px solid ${T.border}`,
                    marginBottom:6, background:T.bg }}>
                    <div style={{ width:10, height:10, borderRadius:"50%", background:statusCol(u.status), flexShrink:0 }} />
                    <span style={{ flex:1, color:T.text, fontWeight:600 }}>{u.id}</span>
                    <Badge label={statusLbl(u.status)} color={statusCol(u.status)} />
                  </div>
                ))}
          </div>
          {assignModal==="edit" && (
            <div style={{ marginTop:12 }}>
              <Btn onClick={deletePoly} danger full>Eliminar polígono</Btn>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════
//  PROPPLAN VIEWER — frontend para leads
// ══════════════════════════════════════════════════════════════════════════
function PropPlanViewer({ dev, onClose }) {
  const pp = dev.propplan||{};
  const [activePlanta, setActivePlanta] = useState(pp.plantas?.[0]?.pid||null);
  const [subView, setSubView]  = useState("masterplan");
  const [popup, setPopup]      = useState(null);
  const canvasRef = useRef(null);
  const imgRef    = useRef(null);
  const hovered   = useRef(null);

  const planta = (pp.plantas||[]).find(p=>p.pid===activePlanta);
  const polys  = ((pp.polys||{})[activePlanta])||[];
  const units  = dev.unidades||[];
  const dcol   = d=>({vendida:T.success,reservada:T.warning,disponible:T.accent}[d]||T.muted);

  const redraw = useCallback((hovId=null) => {
    const c = canvasRef.current; if(!c)return;
    const ctx=c.getContext("2d"); const W=c.width,H=c.height;
    ctx.clearRect(0,0,W,H);
    polys.forEach(poly=>{
      const unit=units.find(u=>u.uid===poly.unitId);
      const col=dcol(unit?.status||"disponible");
      const pts=poly.points.map(p=>({x:p.x*W,y:p.y*H}));
      const isHov=poly.id===hovId;
      ctx.save();
      ctx.beginPath(); ctx.moveTo(pts[0].x,pts[0].y); pts.slice(1).forEach(p=>ctx.lineTo(p.x,p.y)); ctx.closePath();
      ctx.fillStyle=col; ctx.globalAlpha=isHov?0.4:0.1; ctx.fill();
      ctx.globalAlpha=1; ctx.strokeStyle=col; ctx.lineWidth=isHov?3:1.5; ctx.stroke();
      if(isHov&&unit){
        const cx=pts.reduce((s,p)=>s+p.x,0)/pts.length, cy=pts.reduce((s,p)=>s+p.y,0)/pts.length;
        ctx.font="bold 13px sans-serif"; ctx.textAlign="center"; ctx.textBaseline="middle";
        ctx.shadowColor="rgba(0,0,0,.9)"; ctx.shadowBlur=6; ctx.fillStyle="#fff";
        ctx.fillText(unit.id||"",cx,cy);
      }
      ctx.restore();
    });
  },[polys,units]);

  useEffect(()=>{ redraw(); },[redraw]);

  const pip=(px,py,pts)=>{let inside=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const{x:xi,y:yi}=pts[i],{x:xj,y:yj}=pts[j];if(((yi>py)!==(yj>py))&&(px<(xj-xi)*(py-yi)/(yj-yi)+xi))inside=!inside}return inside;};

  const getHit=(e)=>{
    const c=canvasRef.current; if(!c)return null;
    const r=c.getBoundingClientRect(); const sx=c.width/r.width,sy=c.height/r.height;
    const mx=(e.clientX-r.left)*sx, my=(e.clientY-r.top)*sy;
    const W=c.width,H=c.height;
    for(let i=polys.length-1;i>=0;i--){ const pts=polys[i].points.map(p=>({x:p.x*W,y:p.y*H})); if(pip(mx,my,pts))return polys[i]; }
    return null;
  };

  const handleMove=e=>{ const h=getHit(e); const hid=h?.id||null; if(hid!==hovered.current){hovered.current=hid;redraw(hid);} };
  const handleClick=e=>{ const h=getHit(e); if(h){const u=units.find(x=>x.uid===h.unitId);setPopup(u||null);} else setPopup(null); };

  const setupCanvas=()=>{ const c=canvasRef.current,img=imgRef.current; if(!c||!img)return; c.width=img.offsetWidth;c.height=img.offsetHeight;redraw(); };

  return (
    <div style={{ position:"fixed", inset:0, background:T.bg, zIndex:500, display:"flex", flexDirection:"column", fontFamily:"sans-serif" }}>
      {/* topbar */}
      <div style={{ background:"rgba(9,9,10,0.95)", borderBottom:`1px solid rgba(255,255,255,0.08)`,
        padding:"0 24px", height:52, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <span style={{ fontFamily:"serif", fontSize:18, color:T.gold, fontWeight:300, letterSpacing:"0.06em" }}>{dev.name}</span>
          <div style={{ display:"flex", gap:6 }}>
            {["masterplan","galeria","planos","virtual"].map(v=>(
              <button key={v} onClick={()=>setSubView(v)} style={{
                padding:"5px 12px", borderRadius:4, fontSize:11, fontWeight:600, letterSpacing:"0.1em",
                textTransform:"uppercase", cursor:"pointer",
                background:subView===v?T.gold:"transparent", color:subView===v?"#0f0f0f":T.muted,
                border:`1px solid ${subView===v?T.gold:"rgba(255,255,255,0.15)"}`,
              }}>{v==="masterplan"?"Masterplan":v==="galeria"?"Galería":v==="planos"?"Planos":"Tour 360°"}</button>
            ))}
          </div>
        </div>
        <button onClick={onClose} style={{ background:"none", border:`1px solid rgba(255,255,255,0.2)`,
          color:"rgba(255,255,255,0.5)", cursor:"pointer", padding:"5px 12px", borderRadius:4, fontSize:12 }}>← Volver al admin</button>
      </div>

      <div style={{ flex:1, overflow:"auto", position:"relative" }}>
        {/* MASTERPLAN */}
        {subView==="masterplan" && (
          <div style={{ display:"flex", height:"100%" }}>
            {/* floor tabs */}
            {pp.plantas&&pp.plantas.length>0 && (
              <div style={{ width:90, background:"rgba(0,0,0,0.6)", display:"flex", flexDirection:"column", gap:2, padding:"8px 0" }}>
                {pp.plantas.map(p=>(
                  <button key={p.pid} onClick={()=>setActivePlanta(p.pid)} style={{
                    padding:"10px 8px", textAlign:"center", fontSize:10, fontWeight:600,
                    letterSpacing:"0.08em", textTransform:"uppercase",
                    color:activePlanta===p.pid?T.gold:"rgba(255,255,255,0.4)",
                    background:activePlanta===p.pid?"rgba(196,164,107,0.12)":"transparent",
                    border:"none", borderRight:activePlanta===p.pid?`2px solid ${T.gold}`:"2px solid transparent",
                    cursor:"pointer",
                  }}>{p.nombre}</button>
                ))}
              </div>
            )}
            <div style={{ flex:1, position:"relative", overflow:"hidden" }}>
              {planta
                ? <>
                    <img ref={imgRef} src={planta.img?.src} onLoad={setupCanvas}
                      style={{ width:"100%", height:"100%", objectFit:"contain", display:"block", pointerEvents:"none" }} />
                    <canvas ref={canvasRef} onMouseMove={handleMove} onMouseLeave={()=>{hovered.current=null;redraw(null);}}
                      onClick={handleClick} style={{ position:"absolute",top:0,left:0,width:"100%",height:"100%",cursor:"pointer" }} />
                    {/* legend */}
                    <div style={{ position:"absolute", bottom:16, right:16, background:"rgba(9,9,10,0.8)",
                      border:"1px solid rgba(255,255,255,0.1)", padding:"8px 14px", borderRadius:4, display:"flex", gap:12 }}>
                      {[["Disponible",T.accent],["Reservado",T.warning],["Vendido",T.success]].map(([l,c])=>(
                        <div key={l} style={{ display:"flex", alignItems:"center", gap:5 }}>
                          <div style={{ width:9,height:9,borderRadius:"50%",background:c }} />
                          <span style={{ fontSize:10,color:"rgba(255,255,255,0.5)" }}>{l}</span>
                        </div>
                      ))}
                    </div>
                  </>
                : <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"100%", color:T.muted }}>
                    Seleccioná una planta o cargá plantas en el admin
                  </div>}
              {/* popup */}
              {popup && (
                <div style={{ position:"absolute", top:70, right:20, width:240,
                  background:"rgba(12,12,14,0.97)", border:`1px solid rgba(255,255,255,0.1)`,
                  borderRadius:8, boxShadow:"0 20px 60px rgba(0,0,0,0.7)", overflow:"hidden" }}>
                  <div style={{ height:3, background:dcol(popup.status) }} />
                  <div style={{ padding:"12px 14px" }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                      <span style={{ fontWeight:800, fontSize:18, color:dcol(popup.status) }}>Unidad {popup.id}</span>
                      <button onClick={()=>setPopup(null)} style={{ background:"none",border:"none",color:T.muted,cursor:"pointer" }}>✕</button>
                    </div>
                    <Badge label={statusLbl(popup.status)} color={dcol(popup.status)} />
                    <div style={{ marginTop:10, display:"grid", gridTemplateColumns:"1fr 1fr", gap:6 }}>
                      {popup.m2 && <div><p style={{margin:0,fontSize:9,color:"rgba(255,255,255,0.35)",letterSpacing:"0.1em",textTransform:"uppercase"}}>Superficie</p><p style={{margin:0,fontSize:13,color:T.text,fontWeight:600}}>{popup.m2} m²</p></div>}
                      {popup.type && <div><p style={{margin:0,fontSize:9,color:"rgba(255,255,255,0.35)",letterSpacing:"0.1em",textTransform:"uppercase"}}>Tipo</p><p style={{margin:0,fontSize:13,color:T.text,fontWeight:600}}>{popup.type}</p></div>}
                      {popup.price && <div><p style={{margin:0,fontSize:9,color:"rgba(255,255,255,0.35)",letterSpacing:"0.1em",textTransform:"uppercase"}}>Valor</p><p style={{margin:0,fontSize:13,color:T.text,fontWeight:600}}>${Number(popup.price).toLocaleString()}</p></div>}
                      {popup.floor && <div><p style={{margin:0,fontSize:9,color:"rgba(255,255,255,0.35)",letterSpacing:"0.1em",textTransform:"uppercase"}}>Piso</p><p style={{margin:0,fontSize:13,color:T.text,fontWeight:600}}>{popup.floor}</p></div>}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* GALERÍA */}
        {subView==="galeria" && (
          <div style={{ padding:24 }}>
            <h3 style={{ color:T.gold, marginBottom:20, fontFamily:"serif", fontWeight:300, fontSize:22 }}>Galería del Proyecto</h3>
            {(pp.renders||[]).length===0
              ? <Empty icon="🖼️" msg="Sin renders cargados" />
              : <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))", gap:12 }}>
                  {(pp.renders||[]).flatMap(r=>r.imgs||[]).map((img,i)=>(
                    <img key={i} src={img.src} style={{ width:"100%", height:200, objectFit:"cover", borderRadius:10, border:`1px solid ${T.border}` }} />
                  ))}
                </div>}
          </div>
        )}

        {/* PLANOS */}
        {subView==="planos" && (
          <div style={{ padding:24 }}>
            <h3 style={{ color:T.gold, marginBottom:20, fontFamily:"serif", fontWeight:300, fontSize:22 }}>Planos del Proyecto</h3>
            {(pp.planos||[]).length===0
              ? <Empty icon="📄" msg="Sin planos cargados" />
              : <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))", gap:12 }}>
                  {(pp.planos||[]).map(p=>(
                    <div key={p.plid} style={{ background:T.card, borderRadius:10, overflow:"hidden", border:`1px solid ${T.border}` }}>
                      <img src={p.imgs?.[0]?.src} style={{ width:"100%", height:180, objectFit:"cover" }} />
                      <p style={{ margin:0, padding:"10px 12px", color:T.text, fontSize:13 }}>{p.nombre}</p>
                    </div>
                  ))}
                </div>}
          </div>
        )}

        {/* TOUR 360 */}
        {subView==="virtual" && (
          <div style={{ padding:24 }}>
            <h3 style={{ color:T.gold, marginBottom:20, fontFamily:"serif", fontWeight:300, fontSize:22 }}>Tour Virtual 360°</h3>
            {(pp.virtual||[]).length===0
              ? <Empty icon="🔭" msg="Sin escenas 360° cargadas" />
              : <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))", gap:12 }}>
                  {(pp.virtual||[]).map(v=>(
                    <div key={v.vid} style={{ background:T.card, borderRadius:10, overflow:"hidden", border:`1px solid ${T.border}`, cursor:"pointer" }}>
                      <div style={{ position:"relative" }}>
                        <img src={v.img?.src} style={{ width:"100%", height:160, objectFit:"cover" }} />
                        <div style={{ position:"absolute", top:8, right:8, background:"rgba(0,0,0,0.6)",
                          color:"#fff", fontSize:10, padding:"2px 8px", borderRadius:10 }}>360°</div>
                      </div>
                      <p style={{ margin:0, padding:"10px 12px", color:T.text, fontSize:13 }}>🔭 {v.nombre}</p>
                    </div>
                  ))}
                </div>}
          </div>
        )}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════
//  NEW DESARROLLO MODAL
// ══════════════════════════════════════════════════════════════════════════
function NewDesarrolloModal({ onSave, onClose }) {
  const [form, setForm] = useState({ nombre:"", ubicacion:"", descripcion:"", foto:null });
  const f = k => v => setForm(p=>({...p,[k]:v}));
  const save = () => {
    if (!form.nombre) return;
    const id = uid();
    onSave(emptyDev(form.nombre, id, { ubicacion:form.ubicacion, descripcion:form.descripcion, foto:form.foto }));
  };
  return (
    <Modal title="Nuevo Desarrollo" onClose={onClose}>
      <Input label="Nombre del desarrollo" value={form.nombre} onChange={f("nombre")} placeholder="Torres Palermo, Edificio Sur..." />
      <Input label="Ubicación" value={form.ubicacion} onChange={f("ubicacion")} placeholder="Buenos Aires, Argentina" />
      <Input label="Descripción" value={form.descripcion} onChange={f("descripcion")} textarea />
      <ImgUpload label="Foto de portada" value={form.foto} onChange={f("foto")} />
      <div style={{ display:"flex", gap:8, justifyContent:"flex-end", marginTop:8 }}>
        <Btn onClick={onClose} secondary>Cancelar</Btn>
        <Btn onClick={save}>Crear desarrollo</Btn>
      </div>
    </Modal>
  );
}

// ══════════════════════════════════════════════════════════════════════════
//  ROOT APP
// ══════════════════════════════════════════════════════════════════════════
export default function App() {
  const [state, setState]   = useState(initState);
  const [selDev, setSelDev] = useState(null);
  const [newDevModal, setNewDevModal] = useState(false);

  // persist
  useEffect(() => { saveStore(state); }, [state]);

  const session = state.session;

  const login = user => setState(s=>({...s, session:user}));
  const logout = () => { setState(s=>({...s,session:null})); setSelDev(null); };

  const updateDev = dev => setState(s=>({ ...s, desarrollos: s.desarrollos.map(d=>d.id===dev.id?dev:d) }));

  const addDev = dev => {
    setState(s=>({ ...s, desarrollos:[...s.desarrollos, dev] }));
    setNewDevModal(false);
  };

  const exportDev = () => {
    if (!selDev) return;
    const dev = state.desarrollos.find(d=>d.id===selDev);
    if (!dev) return;
    const blob = new Blob([JSON.stringify(dev,null,2)], { type:"application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `inmocore-${dev.name.replace(/\s+/g,"-")}-backup.json`;
    a.click();
  };

  if (!session) return <Login onLogin={login} />;

  const dev = selDev ? state.desarrollos.find(d=>d.id===selDev) : null;

  if (dev) return (
    <DesarrolloShell
      dev={dev} session={session}
      onUpdate={updateDev}
      onBack={()=>setSelDev(null)}
      onExport={exportDev}
    />
  );

  return (
    <>
      <Home
        session={session}
        desarrollos={state.desarrollos}
        onSelect={setSelDev}
        onNew={()=>setNewDevModal(true)}
        onLogout={logout}
      />
      {newDevModal && <NewDesarrolloModal onSave={addDev} onClose={()=>setNewDevModal(false)} />}
    </>
  );
}
