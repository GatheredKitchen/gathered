// Meal plan, grocery list and macros screens.
import { useState, useEffect } from "react";
import { buildGroceryList } from "./grocery.js";

const C = { bg:"#FBF6EE", card:"#FFFDF9", chip:"#F1E7D8", line:"#EDE2D1", ink:"#3B332C", soft:"#6F6359", accent:"#A4502F" };
const SERIF = "'Fraunces',Georgia,serif";
const MEALS = ["Breakfast","Lunch","Dinner","Snack"];

const h1 = { fontFamily:SERIF, fontWeight:500, fontSize:"2rem" };
const card = { background:C.card, borderRadius:22, padding:"16px 18px" };
const pill = (on) => ({ minHeight:40, padding:"0 16px", borderRadius:20, border:0, fontWeight:700, fontSize:"0.9rem", cursor:"pointer", background:on?C.accent:C.chip, color:on?"#FFFFFF":C.ink });
const linkBtn = { minHeight:44, border:0, background:"none", color:C.accent, fontWeight:700, fontSize:"0.95rem", cursor:"pointer" };

// Local calendar date as YYYY-MM-DD.
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;

const weekOf = (offset) => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() + offset * 7);
  return Array.from({ length:7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
};

// Loads and edits the signed-in user's plan for one week.
function useWeek(supabase, showToast) {
  const [offset, setOffset] = useState(0);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const days = weekOf(offset);
  const from = iso(days[0]), to = iso(days[6]);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setEntries([]);
    supabase.from("meal_plan").select("*").gte("day", from).lte("day", to).order("created_at", { ascending:true })
      .then(({ data, error }) => {
        if (!current) return;
        if (error) showToast("Couldn't load your meal plan.", "err");
        else setEntries(data || []);
        setLoading(false);
      });
    return () => { current = false; };
  }, [from]);

  const add = async (day, meal, recipeId) => {
    const { data, error } = await supabase.from("meal_plan").insert([{ day, meal, recipe_id:recipeId }]).select();
    if (error || !data) return showToast("Couldn't add that meal.", "err");
    setEntries(prev => [...prev, data[0]]);
  };
  const update = async (id, changes) => {
    const { error } = await supabase.from("meal_plan").update(changes).eq("id", id);
    if (error) return showToast("Couldn't save that change.", "err");
    setEntries(prev => prev.map(e => e.id === id ? { ...e, ...changes } : e));
  };
  const remove = async (id) => {
    const { error } = await supabase.from("meal_plan").delete().eq("id", id);
    if (error) return showToast("Couldn't remove that meal.", "err");
    setEntries(prev => prev.filter(e => e.id !== id));
  };
  return { days, entries, loading, offset, setOffset, add, update, remove };
}

function WeekPicker({ days, offset, setOffset }) {
  const fmt = (d) => d.toLocaleDateString("en-US", { month:"short", day:"numeric" });
  return (
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",margin:"10px 0 12px"}}>
      <button aria-label="Previous week" style={pill(false)} onClick={()=>setOffset(offset-1)}>‹</button>
      <div style={{fontWeight:700}}>{offset===0 ? "This week" : offset===1 ? "Next week" : "Week"} · {fmt(days[0])} – {fmt(days[6])}</div>
      <button aria-label="Next week" style={pill(false)} onClick={()=>setOffset(offset+1)}>›</button>
    </div>
  );
}

const dayLabel = (d) => d.toLocaleDateString("en-US", { weekday:"long", month:"short", day:"numeric" });

function RecipePicker({ day, recipes, onPick, onClose }) {
  const [meal, setMeal] = useState("Dinner");
  const [search, setSearch] = useState("");
  const list = recipes.filter(r => !search || r.title?.toLowerCase().includes(search.toLowerCase()));
  return (
    <div style={{position:"fixed",inset:0,zIndex:55,background:C.bg,overflowY:"auto",overflowX:"hidden",overscrollBehavior:"contain",touchAction:"pan-y pinch-zoom"}}>
      <div style={{maxWidth:640,margin:"0 auto",padding:"calc(env(safe-area-inset-top,0px) + 12px) 20px 40px",display:"flex",flexDirection:"column",gap:12}}>
        <button style={{...linkBtn,alignSelf:"flex-start"}} onClick={onClose}>Back</button>
        <h2 style={{fontFamily:SERIF,fontWeight:500,fontSize:"1.6rem"}}>Add to {dayLabel(day)}</h2>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          {MEALS.map(m => <button key={m} style={pill(meal===m)} onClick={()=>setMeal(m)}>{m}</button>)}
        </div>
        <input aria-label="Search recipes" placeholder="Search your recipes" value={search} onChange={e=>setSearch(e.target.value)} style={{minHeight:48,padding:"0 20px",borderRadius:24,border:`1px solid ${C.line}`,background:C.card,fontSize:"1rem",color:C.ink,outline:"none"}}/>
        {list.length===0 && <div style={{color:C.soft,textAlign:"center",padding:24}}>{recipes.length ? "No matches." : "Add a recipe first with the + button."}</div>}
        {list.map(r => (
          <button key={r.id} onClick={()=>onPick(meal, r.id)} style={{...card,border:0,textAlign:"left",cursor:"pointer",display:"flex",gap:12,alignItems:"center",color:C.ink,fontSize:"1rem"}}>
            <span style={{fontSize:"1.6rem"}}>{r.image}</span><span style={{fontWeight:700}}>{r.title}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function GroceryList({ entries, byId, weekKey, showToast }) {
  const storeKey = `gathered-grocery-${weekKey}`;
  const [checked, setChecked] = useState(() => { try { return JSON.parse(localStorage.getItem(storeKey)) || {}; } catch { return {}; } });
  const toggle = (id) => setChecked(prev => {
    const next = { ...prev, [id]: !prev[id] };
    try { localStorage.setItem(storeKey, JSON.stringify(next)); } catch {}
    return next;
  });
  const groups = buildGroceryList(entries, byId);
  if (!groups.length) return <div style={{...card,color:C.soft}}>Plan a few meals and your list appears here.</div>;

  // The text and copy versions leave out what is already checked off.
  const text = "Grocery list\n" + groups.map(g => {
    const left = g.items.filter(i => !checked[i.id]);
    return left.length ? `\n${g.aisle}\n${left.map(i => `- ${i.text}`).join("\n")}` : "";
  }).join("");
  const copy = () => navigator.clipboard.writeText(text).then(()=>showToast("List copied"), ()=>showToast("Couldn't copy.", "err"));

  return (
    <div style={{display:"flex",flexDirection:"column",gap:12}}>
      <div style={{display:"flex",gap:8}}>
        <button style={{...pill(true),flex:1,minHeight:48}} onClick={()=>{ window.location.href = `sms:?&body=${encodeURIComponent(text)}`; }}>Text me this list</button>
        <button style={{...pill(false),minHeight:48}} onClick={copy}>Copy</button>
      </div>
      {groups.map(g => (
        <div key={g.aisle} style={card}>
          <div style={{fontFamily:SERIF,color:C.accent,marginBottom:4}}>{g.aisle}</div>
          {g.items.map(i => (
            <label key={i.id} style={{display:"flex",gap:12,alignItems:"center",minHeight:44,cursor:"pointer"}}>
              <input type="checkbox" checked={!!checked[i.id]} onChange={()=>toggle(i.id)} style={{width:20,height:20,accentColor:C.accent,flexShrink:0}}/>
              <span style={{textDecoration:checked[i.id]?"line-through":"none",color:checked[i.id]?C.soft:C.ink}}>{i.text}</span>
            </label>
          ))}
        </div>
      ))}
    </div>
  );
}

// What free accounts see in place of a Pro screen.
export function ProOnly({ title, text, onUpgrade }) {
  return (
    <div>
      <h1 style={{...h1,marginBottom:14}}>{title}</h1>
      <div style={{...card,lineHeight:1.7}}>
        <div style={{fontWeight:700,marginBottom:6}}>Part of Gathered Pro.</div>
        <div style={{color:C.soft,marginBottom:14}}>{text}</div>
        <button style={{...pill(true),width:"100%",minHeight:48}} onClick={onUpgrade}>Upgrade to Pro</button>
      </div>
    </div>
  );
}

export function PlanTab({ supabase, recipes, onOpen, showToast }) {
  const week = useWeek(supabase, showToast);
  const [view, setView] = useState("Meals");
  const [picking, setPicking] = useState(null);
  const byId = new Map(recipes.map(r => [r.id, r]));
  const today = iso(new Date());

  return (
    <div>
      <h1 style={{...h1,marginBottom:12}}>Meal plan</h1>
      <div style={{display:"flex",gap:8}}>
        {["Meals","Grocery list"].map(v => <button key={v} style={{...pill(view===v),flex:1}} onClick={()=>setView(v)}>{v}</button>)}
      </div>
      <WeekPicker days={week.days} offset={week.offset} setOffset={week.setOffset}/>
      {week.loading ? <div style={{color:C.soft,textAlign:"center",padding:32}}>Loading…</div> : view==="Grocery list" ? (
        <GroceryList key={iso(week.days[0])} weekKey={iso(week.days[0])} entries={week.entries} byId={byId} showToast={showToast}/>
      ) : (
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          {week.days.map(d => {
            const key = iso(d);
            const planned = week.entries.filter(e => e.day===key).sort((a,b) => MEALS.indexOf(a.meal) - MEALS.indexOf(b.meal));
            return (
              <div key={key} style={{...card,border:`1px solid ${key===today?C.accent:"transparent"}`}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <div style={{fontWeight:700}}>{dayLabel(d)}</div>
                  <button style={linkBtn} onClick={()=>setPicking(d)}>+ Add</button>
                </div>
                {planned.map(e => {
                  const r = byId.get(e.recipe_id);
                  if (!r) return null;
                  return (
                    <div key={e.id} style={{borderTop:`1px solid ${C.line}`,padding:"10px 0 4px"}}>
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <button onClick={()=>onOpen(r)} style={{flex:1,textAlign:"left",border:0,background:"none",cursor:"pointer",color:C.ink,fontSize:"1rem",padding:0}}>
                          <span style={{display:"block",fontSize:"0.75rem",color:C.soft}}>{e.meal}</span>{r.image} {r.title}
                        </button>
                        <button aria-label={`Remove ${r.title}`} onClick={()=>week.remove(e.id)} style={{...linkBtn,color:C.soft,minWidth:44}}>×</button>
                      </div>
                      <label style={{display:"flex",alignItems:"center",gap:8,fontSize:"0.8rem",color:C.soft,marginTop:4}}>
                        On the grocery list:
                        <select value={Number(e.batches)} onChange={ev=>week.update(e.id, { batches:Number(ev.target.value) })} style={{minHeight:36,borderRadius:12,border:`1px solid ${C.line}`,background:C.bg,color:C.ink,fontSize:"1rem",padding:"0 8px"}}>
                          <option value={1}>1 batch</option>
                          <option value={0.5}>½ batch</option>
                          <option value={2}>2 batches</option>
                          <option value={3}>3 batches</option>
                          <option value={0}>Leftovers (skip)</option>
                        </select>
                      </label>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
      {picking && <RecipePicker day={picking} recipes={recipes} onClose={()=>setPicking(null)} onPick={(meal, id)=>{ week.add(iso(picking), meal, id); setPicking(null); }}/>}
    </div>
  );
}

const hasMacros = (r) => r && r.calories != null;

export function MacroNumbers({ calories, protein, carbs, fat }) {
  return (
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",textAlign:"center",gap:4}}>
      {[["Calories",calories,""],["Protein",protein,"g"],["Carbs",carbs,"g"],["Fat",fat,"g"]].map(([label,v,unit]) => (
        <div key={label}>
          <div style={{fontFamily:SERIF,fontSize:"1.3rem"}}>{Math.round(Number(v))}{unit}</div>
          <div style={{fontSize:"0.72rem",color:C.soft}}>{label}</div>
        </div>
      ))}
    </div>
  );
}

// Shows a recipe's saved estimate, or a button to get one.
export function RecipeMacros({ recipe, onEstimate }) {
  const [busy, setBusy] = useState(false);
  if (hasMacros(recipe)) return (
    <div style={card}>
      <MacroNumbers {...recipe}/>
      <div style={{fontSize:"0.72rem",color:C.soft,textAlign:"center",marginTop:8}}>Estimated, per serving</div>
    </div>
  );
  return (
    <button disabled={busy} onClick={async ()=>{ setBusy(true); await onEstimate(recipe.id); setBusy(false); }} style={{...pill(false),minHeight:44,borderRadius:22}}>
      {busy ? "Estimating…" : "Estimate macros"}
    </button>
  );
}

export function MacrosTab({ supabase, recipes, onEstimate, showToast }) {
  const week = useWeek(supabase, showToast);
  const byId = new Map(recipes.map(r => [r.id, r]));

  return (
    <div>
      <h1 style={h1}>Macros</h1>
      <div style={{color:C.soft,marginTop:4,fontSize:"0.9rem"}}>Estimates for what you've planned, not a record of what was eaten.</div>
      <WeekPicker days={week.days} offset={week.offset} setOffset={week.setOffset}/>
      {week.loading ? <div style={{color:C.soft,textAlign:"center",padding:32}}>Loading…</div> : !week.entries.length ? (
        <div style={{...card,color:C.soft}}>Add meals on the Plan tab and they show up here.</div>
      ) : (
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          {week.days.map(d => {
            const planned = week.entries.filter(e => e.day===iso(d) && byId.has(e.recipe_id));
            if (!planned.length) return null;
            const total = { calories:0, protein:0, carbs:0, fat:0 };
            let missing = 0;
            planned.forEach(e => {
              const r = byId.get(e.recipe_id);
              if (!hasMacros(r)) { missing += 1; return; }
              for (const k in total) total[k] += Number(r[k]) * Number(e.servings);
            });
            return (
              <div key={iso(d)} style={card}>
                <div style={{fontWeight:700,marginBottom:10}}>{dayLabel(d)}</div>
                <MacroNumbers {...total}/>
                {missing>0 && <div style={{fontSize:"0.8rem",color:C.accent,marginTop:8}}>Total is missing {missing} meal{missing>1?"s":""} without an estimate.</div>}
                {planned.map(e => {
                  const r = byId.get(e.recipe_id);
                  return (
                    <div key={e.id} style={{borderTop:`1px solid ${C.line}`,marginTop:10,paddingTop:10}}>
                      <div>{r.image} {r.title}</div>
                      {hasMacros(r) ? (
                        <label style={{display:"flex",alignItems:"center",gap:8,fontSize:"0.8rem",color:C.soft,marginTop:6}}>
                          My servings:
                          <select value={Number(e.servings)} onChange={ev=>week.update(e.id, { servings:Number(ev.target.value) })} style={{minHeight:36,borderRadius:12,border:`1px solid ${C.line}`,background:C.bg,color:C.ink,fontSize:"1rem",padding:"0 8px"}}>
                            {[0,0.5,1,1.5,2,3].map(n => <option key={n} value={n}>{n}</option>)}
                          </select>
                        </label>
                      ) : (
                        <div style={{marginTop:6}}><RecipeMacros recipe={r} onEstimate={onEstimate}/></div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
