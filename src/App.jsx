import { useState, useRef, useEffect } from "react";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { scaleIngredient } from "./scale.js";
import { PlanTab, MacrosTab, RecipeMacros, ProOnly } from "./planner.jsx";

// ─── SUPABASE ─────────────────────────────────────────────────────────────────
const SUPABASE_URL = "https://bjbsprypxrmekottuqdg.supabase.co";
const SUPABASE_KEY = "sb_publishable_I7BGVOOAjXcPlLrLZfdsUw_UeuQIyNm";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ─── BRAND ───────────────────────────────────────────────────────────────────
// Warm cream theme. "black" is the text color on accent buttons, "white" is the main ink color.
const B = {
  bg:"#FBF6EE", card:"#FFFDF9", chip:"#F1E7D8", line:"#EDE2D1", ink:"#3B332C", soft:"#6F6359",
  accent:"#A4502F", wordmark:"#8A6A1F",
  black:"#FFFFFF", charcoal:"#FFFDF9", graphite:"#F1E7D8", smoke:"#EDE2D1",
  mid:"#6F6359", silver:"#6F6359", fog:"#3B332C", white:"#3B332C",
  gold:"#A4502F", goldL:"#7E3D24", goldD:"#D9B8A5",
  goldBg:"rgba(164,80,47,0.08)", goldBd:"rgba(164,80,47,0.25)",
};
const SERIF = "'Fraunces',Georgia,serif";
const SANS = "'Nunito Sans',sans-serif";

const APP_NAME    = "Gathered";
const SMS_FOOTER  = "Shared via Gathered · usegathered.app";
const EBOOK_FOOTER = "Gathered · usegathered.app";

const CATEGORIES = ["All","Breakfast","Lunch","Dinner","Dessert","Snacks","Drinks","Sides"];
const FREE_RECIPE_LIMIT = 10;

// Headers for our own API routes: proves who is signed in.
const authHeaders = async () => {
  const { data } = await supabase.auth.getSession();
  return { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token || ""}` };
};

// ─── FORMATTERS ───────────────────────────────────────────────────────────────
const fmtSMS = (r, senderName) =>
`${r.image} ${r.title.toUpperCase()}
From ${senderName}'s Gathered collection

Prep: ${r.prepTime}  |  Cook: ${r.cookTime}  |  Serves: ${r.servings}

INGREDIENTS
${r.ingredients.map(i => "  - " + i).join("\n")}

INSTRUCTIONS
${r.instructions.map((s,i) => `  ${i+1}. ${s}`).join("\n")}${r.notes ? `\n\nNote: ${r.notes}` : ""}

────────────────
${SMS_FOOTER}`;

const fmtCollection = (user, recipes) =>
`${user.name.toUpperCase()}'S GATHERED COLLECTION
${recipes.length} recipes worth keeping

` + recipes.map((r,i) =>
`━━━ ${i+1}. ${r.image} ${r.title} ━━━
${r.category}  ·  Serves ${r.servings}  ·  ${r.prepTime} prep

INGREDIENTS
${r.ingredients.map(x => "  - " + x).join("\n")}

INSTRUCTIONS
${r.instructions.map((x,j) => `  ${j+1}. ${x}`).join("\n")}${r.notes ? `\n\nNote: ${r.notes}` : ""}`
).join("\n\n") + `\n\n────────────────\n${SMS_FOOTER}`;

// ─── EBOOK ────────────────────────────────────────────────────────────────────
const makeEbook = (user, recipes) => {
  const cats = {};
  recipes.forEach(r => { if (!cats[r.category]) cats[r.category]=[]; cats[r.category].push(r); });
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">
<title>${user.name}'s Gathered Collection</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Fraunces:wght@400;500&family=Nunito+Sans:wght@300;400;500;700&display=swap');
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Nunito Sans',sans-serif;background:#FBF6EE;color:#3B332C}
.cover{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:80px;border-bottom:1px solid #A4502F}
.g-wordmark{font-family:'Fraunces',Georgia,serif;font-size:0.85rem;letter-spacing:0.5em;text-transform:uppercase;color:#A4502F;margin-bottom:48px}
.mono{width:90px;height:90px;border-radius:50%;border:1px solid #A4502F;display:flex;align-items:center;justify-content:center;font-family:'Fraunces',Georgia,serif;font-size:2rem;color:#A4502F;margin:0 auto 28px}
.cover-name{font-size:0.72rem;letter-spacing:0.3em;text-transform:uppercase;color:#6F6359;margin-bottom:10px}
.cover h1{font-family:'Fraunces',Georgia,serif;font-size:3.8rem;font-weight:300;color:#3B332C;margin-bottom:10px}
.cover-tag{font-size:0.7rem;letter-spacing:0.25em;text-transform:uppercase;color:#A4502F;margin-top:6px}
.cover-count{font-size:0.78rem;color:#6F6359;margin-top:14px}
.toc{padding:70px 80px;border-bottom:1px solid #EDE2D1}
.toc h2{font-family:'Fraunces',Georgia,serif;font-size:1.3rem;font-weight:300;color:#A4502F;letter-spacing:0.25em;text-transform:uppercase;margin-bottom:36px}
.toc-row{display:flex;justify-content:space-between;align-items:center;padding:13px 0;border-bottom:1px solid #EDE2D1}
.toc-row span:first-child{font-size:0.9rem;color:#3B332C}
.toc-row span:last-child{font-size:0.68rem;letter-spacing:0.15em;text-transform:uppercase;color:#A4502F}
.ch{padding:50px 80px 20px;border-bottom:1px solid #EDE2D1}
.ch h2{font-family:'Fraunces',Georgia,serif;font-size:1.15rem;font-weight:300;color:#A4502F;letter-spacing:0.3em;text-transform:uppercase}
.recipe{padding:50px 80px;border-bottom:1px solid #EDE2D1}
.rh{display:flex;align-items:flex-start;gap:24px;margin-bottom:40px}
.re{font-size:52px}
.rt{font-family:'Fraunces',Georgia,serif;font-size:2.2rem;font-weight:300;color:#3B332C;margin-bottom:12px}
.rm{display:flex;gap:14px;flex-wrap:wrap}
.rm span{font-size:0.68rem;letter-spacing:0.15em;text-transform:uppercase;color:#A4502F;border:1px solid rgba(164,80,47,0.3);padding:4px 12px;border-radius:2px}
.grid{display:grid;grid-template-columns:1fr 2fr;gap:50px}
.lbl{font-size:0.6rem;letter-spacing:0.3em;text-transform:uppercase;color:#A4502F;margin-bottom:18px;padding-bottom:10px;border-bottom:1px solid rgba(164,80,47,0.25)}
.ings{list-style:none}.ings li{padding:9px 0;border-bottom:1px solid #EDE2D1;font-size:0.88rem;color:#3B332C;font-weight:300}
.steps{list-style:none;counter-reset:s}
.steps li{counter-increment:s;display:flex;gap:18px;padding:12px 0;border-bottom:1px solid #EDE2D1;font-size:0.88rem;color:#3B332C;font-weight:300;line-height:1.65}
.steps li::before{content:counter(s);font-family:'Fraunces',Georgia,serif;font-size:1.3rem;color:#A4502F;min-width:20px;line-height:1}
.notes{margin-top:24px;border-left:2px solid #A4502F;padding:12px 18px;font-style:italic;font-size:0.85rem;color:#6F6359;font-weight:300}
.footer{padding:50px;text-align:center}
.footer-brand{font-family:'Fraunces',Georgia,serif;font-size:1rem;letter-spacing:0.4em;text-transform:uppercase;color:#EDE2D1;margin-bottom:6px}
.footer-tag{font-size:0.65rem;letter-spacing:0.2em;text-transform:uppercase;color:#EDE2D1}
</style></head><body>
<div class="cover">
  <div class="g-wordmark">Gathered</div>
  <div class="mono">${user.avatar}</div>
  <div class="cover-name">${user.name}</div>
  <h1>Recipe Collection</h1>
  <div class="cover-tag">Every recipe worth keeping.</div>
  <div class="cover-count">${recipes.length} curated recipes</div>
</div>
<div class="toc">
  <h2>Contents</h2>
  ${recipes.map(r=>`<div class="toc-row"><span>${r.image}&nbsp;&nbsp;${r.title}</span><span>${r.category}</span></div>`).join("")}
</div>
${Object.entries(cats).map(([c,rs])=>`
<div class="ch"><h2>${c}</h2></div>
${rs.map(r=>`
<div class="recipe">
  <div class="rh">
    <div class="re">${r.image}</div>
    <div>
      <div class="rt">${r.title}</div>
      <div class="rm"><span>Prep&nbsp;${r.prepTime}</span><span>Cook&nbsp;${r.cookTime}</span><span>Serves&nbsp;${r.servings}</span></div>
    </div>
  </div>
  <div class="grid">
    <div><div class="lbl">Ingredients</div><ul class="ings">${r.ingredients.map(i=>`<li>${i}</li>`).join("")}</ul></div>
    <div><div class="lbl">Instructions</div><ol class="steps">${r.instructions.map(s=>`<li>${s}</li>`).join("")}</ol>${r.notes?`<div class="notes">${r.notes}</div>`:""}</div>
  </div>
</div>`).join("")}`).join("")}
<div class="footer">
  <div class="footer-brand">Gathered</div>
  <div class="footer-tag">${EBOOK_FOOTER} · ${new Date().getFullYear()}</div>
</div>
</body></html>`;
};

// ─── AI PARSE ─────────────────────────────────────────────────────────────────
const parseFromImages = async (files) => {
  const images = await Promise.all(files.map(async (file) => {
    const b64 = await new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result.split(",")[1]); r.onerror=rej; r.readAsDataURL(file); });
    return { b64, mime: file.type };
  }));
  const res = await fetch("/api/scan", {
    method: "POST",
    headers: await authHeaders(),
    body: JSON.stringify({ images }),
  });
  if (!res.ok) {
    const err = await res.json().catch(()=>({}));
    throw new Error(err?.error || `Error ${res.status}`);
  }
  const data = await res.json();
  return data.recipe;
};

// ─── SPRIG MARK ───────────────────────────────────────────────────────────────
function SprigMark({ size=32 }) {
  return (
    <img
      src="/leaves.png"
      alt="Gathered"
      width={Math.round(size * 1.4)}
      height={Math.round(size * 1.02)}
      style={{ display:"inline-block", objectFit:"contain", flexShrink:0 }}
    />
  );
}

// ─── AUTH SCREEN ──────────────────────────────────────────────────────────────
function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); setSuccess(""); setLoading(true);
    try {
      if (mode === "signup") {
        if (!name.trim()) { setError("Please enter your name."); setLoading(false); return; }
        const { data, error: err } = await supabase.auth.signUp({
          email, password,
          options: { data: { full_name: name.trim() } }
        });
        if (err) throw err;
        if (data.user) {
          setSuccess("Account created! Check your email to confirm, then sign in.");
          setMode("login");
        }
      } else if (mode === "login") {
        const { data, error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
        if (data.user) onAuth(data.user);
      } else if (mode === "reset") {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: "https://usegathered.app"
        });
        if (err) throw err;
        setSuccess("Password reset email sent! Check your inbox.");
      }
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally { setLoading(false); }
  };

  const switchTo = (m) => { setMode(m); setError(""); setSuccess(""); };
  const linkBtn = {background:"none",border:"none",color:B.accent,fontWeight:700,fontSize:"0.9rem",cursor:"pointer",width:"100%",minHeight:44,marginTop:6};

  return (
    <>
      <style>{CSS}</style>
      <div style={{background:B.bg,color:B.ink,padding:"32px 20px 40px",fontFamily:SANS}}>
        <div style={{maxWidth:420,margin:"0 auto"}}>
          <div style={{textAlign:"center",marginBottom:22}}>
            <div style={{display:"flex",justifyContent:"center",marginBottom:10}}><SprigMark size={40}/></div>
            <div style={{fontFamily:SERIF,fontSize:"2rem",fontWeight:500,lineHeight:1.15}}>
              {mode==="login" ? "Welcome back." : mode==="signup" ? "Join Gathered." : "Reset password."}
            </div>
            <div style={{color:B.soft,marginTop:6}}>
              {mode==="login" ? "Sign in to your recipes." : mode==="signup" ? "Your first 10 recipes are free." : "We'll email you a reset link."}
            </div>
          </div>
          <div style={{background:B.card,borderRadius:22,padding:"22px 20px",boxShadow:"0 6px 24px rgba(59,51,44,0.08)"}}>
            <div style={{display:"flex",gap:8,marginBottom:22}}>
              {["login","signup"].map(m=>(
                <button key={m} type="button" onClick={()=>switchTo(m)} style={{flex:1,minHeight:44,borderRadius:22,border:0,fontWeight:700,fontSize:"0.95rem",cursor:"pointer",background:mode===m?B.accent:B.chip,color:mode===m?"#FFFFFF":B.ink}}>
                  {m==="login"?"Sign In":"Sign Up"}
                </button>
              ))}
            </div>
            {error && <div role="alert" style={{background:"#F8E3DE",borderRadius:14,padding:"10px 14px",fontSize:"0.9rem",color:"#8C2F1C",marginBottom:16}}>{error}</div>}
            {success && <div style={{background:"#E8EFE0",borderRadius:14,padding:"10px 14px",fontSize:"0.9rem",color:"#3F5A2E",marginBottom:16}}>{success}</div>}
            <form onSubmit={handleSubmit}>
              {mode==="signup" && (
                <>
                  <label style={LS.lbl}>Your name</label>
                  <input style={LS.inp} placeholder="Your name" value={name} onChange={e=>setName(e.target.value)} autoComplete="name"/>
                </>
              )}
              <label style={LS.lbl}>Email</label>
              <input style={LS.inp} type="email" placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" inputMode="email"/>
              {mode!=="reset" && (
                <>
                  <label style={LS.lbl}>Password</label>
                  <input style={LS.inp} type="password" placeholder={mode==="signup"?"Create a strong password":"Your password"} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==="signup"?"new-password":"current-password"}/>
                </>
              )}
              <button style={{...LS.btn, opacity:loading?0.7:1}} type="submit" disabled={loading}>
                {loading ? "Please wait…" : mode==="login" ? "Sign In" : mode==="signup" ? "Create My Account" : "Send Reset Link"}
              </button>
            </form>
            {mode==="login" && <button type="button" onClick={()=>switchTo("reset")} style={linkBtn}>Forgot your password?</button>}
            {mode==="reset" && <button type="button" onClick={()=>switchTo("login")} style={linkBtn}>Back to sign in</button>}
          </div>
          <div style={{marginTop:18,fontSize:"0.8rem",color:B.soft,textAlign:"center",lineHeight:1.7}}>
            By creating an account you agree to our{" "}
            <a href="/terms.html" target="_blank" style={{color:B.accent}}>Terms of Use</a>
            {" "}and{" "}
            <a href="/privacy.html" target="_blank" style={{color:B.accent}}>Privacy Policy</a>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── SHARE MODAL ──────────────────────────────────────────────────────────────
function ShareModal({ recipe, user, allRecipes, onClose }) {
  const [mode, setMode] = useState(recipe ? "single" : "collection");
  const [shareFormat, setShareFormat] = useState("card");
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);

  const text = mode==="single" ? fmtSMS(recipe, user.name) : fmtCollection(user, allRecipes);
  const copy = () => { navigator.clipboard.writeText(text).then(()=>{ setCopied(true); setTimeout(()=>setCopied(false),2500); }); };
  const openSMS = () => window.location.href = `sms:?body=${encodeURIComponent(text)}`;
  const openEbook = () => { const h=makeEbook(user,allRecipes); window.open(URL.createObjectURL(new Blob([h],{type:"text/html"})),"_blank"); };

  const generateCardImage = async (downloadOnly=false) => {
    if (!recipe) return null;
    setGenerating(true);
    const W = 1080, H = 2400;
    const canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#FBF6EE";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#A4502F";
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 40, W - 80, H - 80);
    ctx.strokeStyle = "rgba(164,80,47,0.3)";
    ctx.lineWidth = 1;
    ctx.strokeRect(56, 56, W - 112, H - 112);
    const cm = 70, cl = 120;
    ctx.strokeStyle = "#A4502F";
    ctx.lineWidth = 3;
    for (const [x, y, dx, dy] of [[cm,cm,1,1],[W-cm,cm,-1,1],[cm,H-cm,1,-1],[W-cm,H-cm,-1,-1]]) {
      ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+dx*cl, y); ctx.moveTo(x,y); ctx.lineTo(x, y+dy*cl); ctx.stroke();
    }
    const sprigImg = new Image();
    sprigImg.crossOrigin = "anonymous";
    await new Promise((resolve) => {
      sprigImg.onload = resolve;
      sprigImg.onerror = resolve;
      sprigImg.src = "/leaves.png";
    });
    if (sprigImg.complete && sprigImg.naturalHeight > 0) {
      const sprigH = 210;
      const sprigW = (sprigImg.width / sprigImg.height) * sprigH;
      ctx.drawImage(sprigImg, W/2 - sprigW/2, 175, sprigW, sprigH);
    }
    ctx.fillStyle = "#A4502F";
    ctx.font = "300 28px serif";
    ctx.textAlign = "center";
    ctx.fillText("FROM THE KITCHEN OF", W/2, 460);
    ctx.fillStyle = "#3B332C";
    ctx.font = "300 68px serif";
    ctx.fillText(user.name, W/2, 540);
    ctx.strokeStyle = "rgba(164,80,47,0.5)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(W/2 - 120, 580); ctx.lineTo(W/2 + 120, 580); ctx.stroke();
    ctx.fillStyle = "#3B332C";
    ctx.font = "300 64px serif";
    const titleLines = wrapText(ctx, recipe.title, W - 240);
    let titleY = 680;
    titleLines.forEach(line => { ctx.fillText(line, W/2, titleY); titleY += 80; });
    ctx.fillStyle = "#6F6359";
    ctx.font = "300 24px sans-serif";
    const meta = [`Serves ${recipe.servings}`, recipe.prepTime ? `Prep ${recipe.prepTime}` : null, recipe.cookTime ? `Cook ${recipe.cookTime}` : null].filter(Boolean).join("  ·  ");
    ctx.fillText(meta, W/2, titleY + 20);
    let y = titleY + 90;
    ctx.fillStyle = "#A4502F";
    ctx.font = "400 20px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("INGREDIENTS", 100, y);
    ctx.strokeStyle = "rgba(164,80,47,0.3)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(100, y + 15); ctx.lineTo(W - 100, y + 15); ctx.stroke();
    y += 55;
    ctx.fillStyle = "#3B332C";
    ctx.font = "300 24px sans-serif";
    const maxIng = 12;
    recipe.ingredients.slice(0, maxIng).forEach(ing => {
      const lines = wrapText(ctx, "\u2022 " + ing, W - 200);
      lines.forEach(l => { ctx.fillText(l, 100, y); y += 36; });
    });
    if (recipe.ingredients.length > maxIng) {
      ctx.fillStyle = "#6F6359";
      ctx.font = "italic 300 20px sans-serif";
      ctx.fillText(`+ ${recipe.ingredients.length - maxIng} more ingredients`, 100, y);
      y += 38;
    }
    y += 30;
    ctx.fillStyle = "#A4502F";
    ctx.font = "400 20px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("INSTRUCTIONS", 100, y);
    ctx.strokeStyle = "rgba(164,80,47,0.3)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(100, y + 15); ctx.lineTo(W - 100, y + 15); ctx.stroke();
    y += 50;
    ctx.fillStyle = "#3B332C";
    ctx.font = "300 22px sans-serif";
    const maxSteps = 8;
    recipe.instructions.slice(0, maxSteps).forEach((step, i) => {
      ctx.fillStyle = "#A4502F";
      ctx.font = "300 28px serif";
      ctx.fillText(`${i + 1}.`, 100, y);
      ctx.fillStyle = "#3B332C";
      ctx.font = "300 22px sans-serif";
      const lines = wrapText(ctx, step, W - 240);
      lines.forEach((l) => { ctx.fillText(l, 150, y); y += 32; });
      y += 8;
    });
    if (recipe.instructions.length > maxSteps) {
      ctx.fillStyle = "#6F6359";
      ctx.font = "italic 300 20px sans-serif";
      ctx.fillText(`+ ${recipe.instructions.length - maxSteps} more steps — full recipe at usegathered.app`, 100, y);
      y += 38;
    }
    ctx.fillStyle = "#A4502F";
    ctx.font = "300 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("GATHERED", W/2, H - 160);
    ctx.strokeStyle = "rgba(164,80,47,0.5)";
    ctx.beginPath(); ctx.moveTo(W/2 - 80, H - 140); ctx.lineTo(W/2 + 80, H - 140); ctx.stroke();
    ctx.fillStyle = "#6F6359";
    ctx.font = "300 20px sans-serif";
    ctx.fillText("usegathered.app · @ByGathered", W/2, H - 105);
    ctx.fillStyle = "#6F6359";
    ctx.font = "italic 300 18px serif";
    ctx.fillText("Every recipe worth keeping.", W/2, H - 75);
    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        if (downloadOnly) {
          const a = document.createElement("a");
          a.href = url;
          a.download = `${recipe.title.replace(/[^a-z0-9]/gi,"-").toLowerCase()}-gathered.png`;
          a.click();
        }
        setGenerating(false);
        resolve({ blob, url });
      }, "image/png");
    });
  };

  function wrapText(ctx, text, maxWidth) {
    const words = text.split(" ");
    const lines = [];
    let current = "";
    for (const word of words) {
      const test = current ? current + " " + word : word;
      if (ctx.measureText(test).width <= maxWidth) { current = test; }
      else { if (current) lines.push(current); current = word; }
    }
    if (current) lines.push(current);
    return lines;
  }

  const downloadCard = () => { generateCardImage(true); };
  const shareCardNative = async () => {
    try {
      const result = await generateCardImage(false);
      if (result && navigator.share && navigator.canShare) {
        const file = new File([result.blob], `${recipe.title}-gathered.png`, { type: "image/png" });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: recipe.title, text: `From the Kitchen of ${user.name} · via Gathered` });
          return;
        }
      }
      downloadCard();
    } catch (err) { console.error(err); }
  };

  return (
    <div style={S.overlay} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{...S.shareBox, maxHeight:"90vh", overflowY:"auto"}}>
        <div style={S.modalTopBar}>
          <div style={S.modalHeading}>Share</div>
          <button style={S.xBtn} onClick={onClose}>✕</button>
        </div>
        {recipe && (
          <div style={{display:"flex",padding:"16px 24px 0",gap:8}}>
            {["single","collection"].map(m=>(
              <button key={m} onClick={()=>setMode(m)} style={{flex:1,padding:"9px 0",border:`1px solid ${mode===m?B.gold:B.smoke}`,background:mode===m?B.gold:"none",color:mode===m?B.black:B.silver,fontSize:"0.72rem",letterSpacing:"0.12em",textTransform:"uppercase",cursor:"pointer",borderRadius:14,fontFamily:"'Nunito Sans',sans-serif",fontWeight:mode===m?600:400}}>
                {m==="single" ? `${recipe.image} This Recipe` : `Full Collection (${allRecipes.length})`}
              </button>
            ))}
          </div>
        )}
        {mode === "single" && recipe && (
          <div style={{display:"flex", gap:8, padding:"14px 24px 0"}}>
            <button onClick={()=>setShareFormat("card")} style={{flex:1, padding:"10px 0", border:`1px solid ${shareFormat==="card"?B.gold:B.smoke}`, background:shareFormat==="card"?"rgba(164,80,47,0.1)":"none", color:shareFormat==="card"?B.gold:B.silver, fontSize:"0.72rem", letterSpacing:"0.1em", cursor:"pointer", borderRadius:14, fontFamily:"'Nunito Sans',sans-serif", fontWeight:shareFormat==="card"?600:400}}>
              Branded Card
            </button>
            <button onClick={()=>setShareFormat("text")} style={{flex:1, padding:"10px 0", border:`1px solid ${shareFormat==="text"?B.gold:B.smoke}`, background:shareFormat==="text"?"rgba(164,80,47,0.1)":"none", color:shareFormat==="text"?B.gold:B.silver, fontSize:"0.72rem", letterSpacing:"0.1em", cursor:"pointer", borderRadius:14, fontFamily:"'Nunito Sans',sans-serif", fontWeight:shareFormat==="text"?600:400}}>
              Text Message
            </button>
          </div>
        )}
        {mode === "single" && shareFormat === "card" && recipe && (
          <div style={{padding:"18px 24px"}}>
            <div style={{background:B.graphite, border:`1px solid ${B.smoke}`, borderRadius:18, padding:"22px 20px", textAlign:"center"}}>
              <div style={{fontSize:"0.62rem", letterSpacing:"0.2em", textTransform:"uppercase", color:B.gold, marginBottom:10}}>Preview</div>
              <div style={{fontFamily:"'Fraunces',Georgia,serif", color:B.white, fontSize:"1.3rem", fontWeight:300, marginBottom:4}}>From the Kitchen of {user.name}</div>
              <div style={{width:60, height:1, background:B.gold, margin:"10px auto", opacity:0.5}}/>
              <div style={{fontFamily:"'Fraunces',Georgia,serif", color:B.gold, fontSize:"1.6rem", fontWeight:300, marginBottom:12}}>{recipe.title}</div>
              <div style={{fontSize:"0.7rem", color:B.silver, marginBottom:6}}>Serves {recipe.servings} · {recipe.ingredients.length} ingredients</div>
            </div>
            <div style={{display:"flex", gap:10, marginTop:16}}>
              <button style={S.goldBtn} onClick={shareCardNative} disabled={generating}>{generating ? "Generating..." : "Share Card"}</button>
              <button style={S.outlineBtn} onClick={downloadCard} disabled={generating}>{generating ? "..." : "Download"}</button>
            </div>
          </div>
        )}
        {(mode === "collection" || shareFormat === "text") && (
          <>
            <div style={{margin:"16px 24px 0",background:B.graphite,border:`1px solid ${B.smoke}`,borderRadius:14,overflow:"hidden"}}>
              <div style={{padding:"8px 14px",fontSize:"0.6rem",letterSpacing:"0.25em",textTransform:"uppercase",color:B.mid,borderBottom:`1px solid ${B.smoke}`}}>Text / SMS Preview</div>
              <pre style={{padding:"14px",fontSize:"0.75rem",color:B.fog,fontFamily:"'Courier New',monospace",whiteSpace:"pre-wrap",maxHeight:210,overflowY:"auto",lineHeight:1.6}}>{text}</pre>
            </div>
            <div style={{display:"flex",gap:10,padding:"16px 24px"}}>
              <button style={S.goldBtn} onClick={openSMS}>Open in Messages</button>
              <button style={{...S.outlineBtn,...(copied?{background:B.smoke,color:B.white,borderColor:B.smoke}:{})}} onClick={copy}>{copied?"Copied":"Copy Text"}</button>
            </div>
          </>
        )}
        {mode==="collection" && (
          <div style={{borderTop:`1px solid ${B.smoke}`,padding:"12px 24px 20px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
            <span style={{fontSize:"0.78rem",color:B.silver}}>Want a polished, printable version?</span>
            <button style={{background:"none",border:"none",color:B.gold,fontSize:"0.8rem",cursor:"pointer",fontFamily:"'Nunito Sans',sans-serif"}} onClick={openEbook}>Generate Ebook</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── RECIPE PAGE ──────────────────────────────────────────────────────────────
function RecipeModal({ recipe, onClose, onShare, onEdit, onPhotoUpload, servingMultiplier, setServingMultiplier, scaleIngredient, uploadingPhoto, justScanned, onDismissScanNotice, onEstimate, isPro }) {
  const photoInputRef = useRef(null);
  const [view, setView] = useState("Ingredients");
  const servings = recipe.servings ? Math.round(recipe.servings * servingMultiplier * 10) / 10 : null;
  const meta = [
    servings && `Serves ${servings}`,
    recipe.prepTime && `Prep ${recipe.prepTime}`,
    recipe.cookTime && `Cook ${recipe.cookTime}`,
  ].filter(Boolean).join(" · ");
  const pill = (on) => ({flex:1,minHeight:44,borderRadius:22,border:0,fontSize:"0.95rem",fontWeight:700,cursor:"pointer",background:on?B.accent:B.chip,color:on?"#FFFFFF":B.ink});
  const card = {background:B.card,borderRadius:22,padding:"4px 18px",listStyle:"none"};

  return (
    <div style={{position:"fixed",inset:0,zIndex:60,background:B.bg,color:B.ink,overflowY:"auto",overflowX:"hidden",overscrollBehavior:"contain",touchAction:"pan-y pinch-zoom"}}>
      <div style={{maxWidth:640,margin:"0 auto",padding:"calc(env(safe-area-inset-top,0px) + 12px) 20px 48px",display:"flex",flexDirection:"column",gap:14}}>
        <div style={{display:"flex",justifyContent:"flex-start",flexWrap:"wrap",gap:8}}>
          <button onClick={onClose} style={{minHeight:44,border:0,background:"none",fontSize:"0.95rem",fontWeight:700,color:B.accent,cursor:"pointer"}}>Back</button>
          <div style={{display:"flex",gap:8}}>
            <button onClick={()=>onShare(recipe)} style={{...pill(false),flex:"0 0 76px"}}>Share</button>
            <button onClick={()=>onEdit(recipe)} style={{...pill(false),flex:"0 0 76px"}}>Edit</button>
          </div>
        </div>
        {recipe.photo_url && <div style={{height:220,borderRadius:22,background:`url(${recipe.photo_url}) center/cover`}}/>}
        <div>
          <h1 style={{fontFamily:SERIF,fontWeight:500,fontSize:"2rem",lineHeight:1.15}}>{recipe.title}</h1>
          {meta && <div style={{fontSize:"0.9rem",color:B.soft,marginTop:6}}>{meta}</div>}
        </div>
        {justScanned && (
          <div style={{padding:"12px 16px",background:B.goldBg,borderRadius:16,display:"flex",gap:10,fontSize:"0.9rem",lineHeight:1.5}}>
            <div style={{flex:1}}>Recipe scanned. Check it for accuracy, and tap <strong>Edit</strong> to fix anything.</div>
            <button onClick={onDismissScanNotice} aria-label="Dismiss" style={{background:"none",border:0,color:B.soft,fontSize:"1.3rem",cursor:"pointer"}}>×</button>
          </div>
        )}
        {isPro && <RecipeMacros recipe={recipe} onEstimate={onEstimate}/>}
        <div style={{display:"flex",gap:8}}>
          {[0.5,1,2,3].map(m=>(
            <button key={m} onClick={()=>setServingMultiplier(m)} style={pill(servingMultiplier===m)}>{m===0.5?"½x":`${m}x`}</button>
          ))}
        </div>
        <div style={{display:"flex",gap:8}}>
          {["Ingredients","Steps"].map(v=>(
            <button key={v} onClick={()=>setView(v)} style={pill(view===v)}>{v}</button>
          ))}
        </div>
        {view==="Ingredients" ? (
          <ul style={card}>
            {(recipe.ingredients||[]).map((ing,i)=>(
              <li key={i} style={{padding:"11px 0",borderTop:i?`1px solid ${B.line}`:"none",lineHeight:1.4}}>{scaleIngredient(ing, servingMultiplier)}</li>
            ))}
          </ul>
        ) : (
          <ol style={card}>
            {(recipe.instructions||[]).map((step,i)=>(
              <li key={i} style={{display:"flex",gap:14,padding:"14px 0",borderTop:i?`1px solid ${B.line}`:"none",lineHeight:1.6}}>
                <span style={{fontFamily:SERIF,fontSize:"1.2rem",color:B.accent,minWidth:22}}>{i+1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        )}
        {recipe.notes && <div style={{background:B.chip,borderRadius:18,padding:"14px 18px",fontSize:"0.95rem",lineHeight:1.6}}>{recipe.notes}</div>}
        <input type="file" accept="image/*" ref={photoInputRef} style={{display:"none"}} onChange={(e)=>{ if(e.target.files[0]) onPhotoUpload(recipe.id, e.target.files[0]); e.target.value=""; }}/>
        <button onClick={()=>photoInputRef.current?.click()} disabled={uploadingPhoto} style={{minHeight:44,borderRadius:22,background:"none",border:`1px dashed ${B.goldD}`,color:B.accent,fontWeight:700,cursor:"pointer"}}>
          {uploadingPhoto ? "Uploading…" : recipe.photo_url ? "Replace photo" : "Add a photo of the finished dish"}
        </button>
        <div style={{fontSize:"0.78rem",color:B.soft,textAlign:"center",lineHeight:1.6}}>
          Review recipes for accuracy before cooking. Check for allergens and dietary restrictions.
        </div>
      </div>
    </div>
  );
}

// ─── EDIT RECIPE MODAL ────────────────────────────────────────────────────────
function EditRecipeModal({ recipe, onClose, onSave, onDelete }) {
  const [form, setForm] = useState({
    title: recipe.title || "",
    category: recipe.category || "Dinner",
    tags: (recipe.tags || []).join(", "),
    servings: recipe.servings || 4,
    prepTime: recipe.prepTime || recipe.prep_time || "",
    cookTime: recipe.cookTime || recipe.cook_time || "",
    image: recipe.image || "",
    ingredients: (recipe.ingredients || []).join("\n"),
    instructions: (recipe.instructions || []).join("\n"),
    notes: recipe.notes || "",
  });

  const handleSave = () => {
    const updates = {
      title: form.title.trim(),
      category: form.category,
      tags: form.tags.split(",").map(t => t.trim()).filter(Boolean),
      servings: parseInt(form.servings) || 4,
      prepTime: form.prepTime,
      cookTime: form.cookTime,
      image: form.image || "",
      ingredients: form.ingredients.split("\n").map(s => s.trim()).filter(Boolean),
      instructions: form.instructions.split("\n").map(s => s.trim()).filter(Boolean),
      notes: form.notes,
    };
    onSave(recipe.id, updates);
  };

  const inputStyle = {
    width:"100%", padding:"10px 12px", background:B.charcoal, color:B.fog,
    border:`1px solid ${B.smoke}`, borderRadius:14, fontSize:"1rem",
    fontFamily:"'Nunito Sans',sans-serif", boxSizing:"border-box", outline:"none"
  };
  const labelStyle = {
    display:"block", fontSize:"0.64rem", letterSpacing:"0.14em",
    textTransform:"uppercase", color:B.gold, marginBottom:6, fontWeight:500
  };

  return (
    <div style={S.overlay} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{...S.shareBox, maxWidth:600, maxHeight:"90vh", overflowY:"auto"}}>
        <div style={{padding:"20px 28px", borderBottom:`1px solid ${B.smoke}`, display:"flex", justifyContent:"space-between", alignItems:"center", position:"sticky", top:0, background:B.graphite, zIndex:1}}>
          <div style={{color:B.white, fontFamily:"'Fraunces',Georgia,serif", fontSize:"1.4rem", fontWeight:300}}>Edit Recipe</div>
          <button onClick={onClose} style={{background:"none", border:"none", color:B.silver, fontSize:"1.4rem", cursor:"pointer"}}>×</button>
        </div>
        <div style={{padding:"24px 28px"}}>
          <div style={{marginBottom:14}}>
            <label style={labelStyle}>Title</label>
            <input style={inputStyle} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} />
          </div>
          <div style={{display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:12, marginBottom:14}}>
            <div>
              <label style={labelStyle}>Emoji</label>
              <input style={inputStyle} value={form.image} onChange={e=>setForm({...form,image:e.target.value})} maxLength={2} />
            </div>
            <div>
              <label style={labelStyle}>Category</label>
              <select style={inputStyle} value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>
                {CATEGORIES.filter(c=>c!=="All").map(c=><option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Servings</label>
              <input style={inputStyle} type="number" value={form.servings} onChange={e=>setForm({...form,servings:e.target.value})} />
            </div>
          </div>
          <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:14}}>
            <div>
              <label style={labelStyle}>Prep Time</label>
              <input style={inputStyle} value={form.prepTime} onChange={e=>setForm({...form,prepTime:e.target.value})} placeholder="15 minutes" />
            </div>
            <div>
              <label style={labelStyle}>Cook Time</label>
              <input style={inputStyle} value={form.cookTime} onChange={e=>setForm({...form,cookTime:e.target.value})} placeholder="30 minutes" />
            </div>
          </div>
          <div style={{marginBottom:14}}>
            <label style={labelStyle}>Tags (comma separated)</label>
            <input style={inputStyle} value={form.tags} onChange={e=>setForm({...form,tags:e.target.value})} placeholder="cookies, bars, family favorite" />
          </div>
          <div style={{marginBottom:14}}>
            <label style={labelStyle}>Ingredients (one per line)</label>
            <textarea style={{...inputStyle, minHeight:140, resize:"vertical"}} value={form.ingredients} onChange={e=>setForm({...form,ingredients:e.target.value})} />
          </div>
          <div style={{marginBottom:14}}>
            <label style={labelStyle}>Instructions (one step per line)</label>
            <textarea style={{...inputStyle, minHeight:140, resize:"vertical"}} value={form.instructions} onChange={e=>setForm({...form,instructions:e.target.value})} />
          </div>
          <div style={{marginBottom:18}}>
            <label style={labelStyle}>Notes</label>
            <textarea style={{...inputStyle, minHeight:70, resize:"vertical"}} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Any special notes..." />
          </div>
          <div style={{display:"flex", gap:10}}>
            <button onClick={onClose} style={{flex:1, padding:"12px", background:"none", color:B.silver, border:`1px solid ${B.smoke}`, borderRadius:14, fontSize:"0.8rem", cursor:"pointer", fontFamily:"'Nunito Sans',sans-serif"}}>Cancel</button>
            <button onClick={handleSave} style={{flex:1, padding:"12px", background:B.gold, color:B.black, border:"none", borderRadius:14, fontSize:"0.8rem", fontWeight:600, cursor:"pointer", fontFamily:"'Nunito Sans',sans-serif"}}>Save Changes</button>
          </div>
          <button onClick={()=>onDelete(recipe)} style={{width:"100%",minHeight:44,marginTop:14,background:"none",border:0,color:"#9C3B25",fontWeight:700,cursor:"pointer"}}>Delete recipe</button>
        </div>
      </div>
    </div>
  );
}

// ─── DELETE CONFIRMATION MODAL ────────────────────────────────────────────────
function DeleteRecipeModal({ recipe, onClose, onConfirm }) {
  return (
    <div style={S.overlay} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{...S.shareBox, maxWidth:420}}>
        <div style={{padding:"32px 28px 20px", textAlign:"center"}}>
          <div style={{color:B.white, fontFamily:"'Fraunces',Georgia,serif", fontSize:"1.6rem", fontWeight:300, marginBottom:10}}>Delete Recipe?</div>
          <div style={{color:B.silver, fontSize:"0.88rem", lineHeight:1.5, marginBottom:6}}>
            This will permanently remove <strong style={{color:B.white}}>{recipe.title}</strong> from your collection.
          </div>
          <div style={{color:B.mid, fontSize:"0.76rem", fontStyle:"italic"}}>This action cannot be undone.</div>
        </div>
        <div style={{padding:"0 28px 28px", display:"flex", gap:10}}>
          <button onClick={onClose} style={{flex:1, padding:"12px", background:"none", color:B.silver, border:`1px solid ${B.smoke}`, borderRadius:14, fontSize:"0.8rem", cursor:"pointer", fontFamily:"'Nunito Sans',sans-serif"}}>Cancel</button>
          <button onClick={()=>onConfirm(recipe)} style={{flex:1, padding:"12px", background:"#7A1515", color:B.white, border:"none", borderRadius:14, fontSize:"0.8rem", fontWeight:600, cursor:"pointer", fontFamily:"'Nunito Sans',sans-serif"}}>Delete</button>
        </div>
      </div>
    </div>
  );
}

// ─── UPGRADE MODAL ────────────────────────────────────────────────────────────
function UpgradeModal({ onClose, onUpgrade, recipeCount }) {
  return (
    <div style={S.overlay} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{...S.shareBox,maxWidth:440}}>
        <div style={{padding:"36px 32px 28px",textAlign:"center",borderBottom:`1px solid ${B.smoke}`}}>
          <div style={{display:"flex",justifyContent:"center",marginBottom:18}}>
            <SprigMark size={44}/>
          </div>
          <div style={{fontSize:"0.6rem",letterSpacing:"0.3em",textTransform:"uppercase",color:B.gold,marginBottom:10}}>Gathered Pro</div>
          <div style={{fontFamily:"'Fraunces',Georgia,serif",fontSize:"2rem",fontWeight:300,color:B.white,lineHeight:1.15,marginBottom:12}}>
            Every recipe<br/>worth keeping.
          </div>
          <div style={{fontSize:"0.84rem",color:B.silver,fontWeight:300,lineHeight:1.7}}>
            {recipeCount >= FREE_RECIPE_LIMIT
              ? `You've gathered all ${FREE_RECIPE_LIMIT} of your free recipes. Upgrade to keep building your collection.`
              : "Unlock unlimited recipes, your personalized ebook, meal planning and more."}
          </div>
        </div>
        <div style={{padding:"24px 32px"}}>
          <div style={{display:"flex",alignItems:"baseline",justifyContent:"center",gap:6,marginBottom:22}}>
            <span style={{fontFamily:"'Fraunces',Georgia,serif",fontSize:"3rem",color:B.gold,lineHeight:1,fontWeight:300}}>$9.99</span>
            <span style={{fontSize:"0.82rem",color:B.mid}}>/month</span>
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:24}}>
            {[
              "Unlimited recipes + AI scanning",
              "Personalized ebook generation",
              "SMS sharing & export",
              "Meal planner, grocery list and macros",
              "Cancel anytime",
            ].map(f=>(
              <div key={f} style={{display:"flex",alignItems:"center",gap:11,fontSize:"0.86rem",color:B.fog,fontWeight:300}}>
                <span style={{color:B.gold,fontSize:"0.7rem"}}>✦</span>{f}
              </div>
            ))}
          </div>
          <button onClick={onUpgrade} style={{width:"100%",padding:"14px",background:B.gold,color:B.black,border:"none",borderRadius:14,fontSize:"0.84rem",fontWeight:600,letterSpacing:"0.12em",textTransform:"uppercase",cursor:"pointer",marginBottom:10,fontFamily:"'Nunito Sans',sans-serif"}}>
            Upgrade to Pro
          </button>
          <button onClick={onClose} style={{width:"100%",padding:"10px",background:"none",color:B.mid,border:"none",fontSize:"0.76rem",cursor:"pointer",fontFamily:"'Nunito Sans',sans-serif"}}>
            Maybe later
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [subscription, setSubscription] = useState({ tier: "free", status: "free" });
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [recipes, setRecipes] = useState([]);
  const [editingRecipe, setEditingRecipe] = useState(null);
  const [deletingRecipe, setDeletingRecipe] = useState(null);
  const [servingMultiplier, setServingMultiplier] = useState(1);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [justScanned, setJustScanned] = useState(false);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [loadingRecipes, setLoadingRecipes] = useState(false);
  const [tab, setTab] = useState("Recipes");
  const [cat, setCat] = useState("All");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [shareTarget, setShareTarget] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState(null);
  const fileRef = useRef();

  const showToast = (msg, type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null),3200); };

  // ── Auth listener ──────────────────────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) {
        loadUser(session.user);
        window.hideLanding?.();
      } else {
        window.showLanding?.();
      }
      setLoadingAuth(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        loadUser(session.user);
        window.hideLanding?.();
      } else {
        setUser(null);
        setRecipes([]);
        window.showLanding?.();
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const loadUser = async (authUser) => {
    const name = authUser.user_metadata?.full_name || authUser.email.split("@")[0];
    const avatar = name.slice(0,2).toUpperCase();
    setUser({ id: authUser.id, name, avatar, email: authUser.email });
    loadRecipes(authUser.id);
    loadSubscription(authUser.id);
  };

  const loadSubscription = async (userId) => {
    const { data } = await supabase.from("subscriptions").select("*").eq("user_id", userId).maybeSingle();
    if (data) setSubscription({ tier: data.tier || "free", status: data.status || "free", customerId: data.stripe_customer_id });
    else setSubscription({ tier: "free", status: "free" });
  };

  const isPro = subscription.tier === "pro" && (subscription.status === "active" || subscription.status === "trialing");

  const handleUpgrade = async () => {
    try {
      const res = await fetch("/api/create-checkout", {
        method: "POST",
        headers: await authHeaders(),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else showToast("Couldn't open checkout. Please try again.", "err");
    } catch { showToast("Something went wrong. Please try again.", "err"); }
  };

  const handleManageBilling = async () => {
    if (!subscription.customerId) return showToast("No billing info found.", "err");
    try {
      const res = await fetch("/api/customer-portal", {
        method: "POST",
        headers: await authHeaders(),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } catch { showToast("Couldn't open billing portal.", "err"); }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("upgraded") === "true") {
      showToast("Welcome to Gathered Pro!", "ok");
      setTimeout(() => { if (user) loadSubscription(user.id); }, 2000);
      window.history.replaceState({}, "", "/");
    }
    if (params.get("upgrade_canceled") === "true") {
      window.history.replaceState({}, "", "/");
    }
  }, [user]);

  const loadRecipes = async (userId) => {
    setLoadingRecipes(true);
    const { data, error } = await supabase.from("recipes").select("*").eq("user_id", userId).order("created_at", { ascending: false });
    if (!error && data) setRecipes(data);
    setLoadingRecipes(false);
  };

  const saveRecipe = async (parsed) => {
    const recipe = {
      user_id: user.id,
      title: parsed.title,
      category: parsed.category,
      tags: parsed.tags,
      servings: parsed.servings,
      prep_time: parsed.prepTime,
      cook_time: parsed.cookTime,
      image: parsed.image,
      ingredients: parsed.ingredients,
      instructions: parsed.instructions,
      notes: parsed.notes || "",
    };
    const { data, error } = await supabase.from("recipes").insert([recipe]).select();
    if (!error && data) {
      const savedRecipe = { ...data[0], prepTime: data[0].prep_time, cookTime: data[0].cook_time };
      setRecipes(prev => [savedRecipe, ...prev]);
      return savedRecipe;
    } else {
      showToast("Failed to save recipe. Please try again.", "err");
      return null;
    }
  };

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    setUploading(true);
    try {
      const parsed = await parseFromImages(files);
      if (!parsed.title) throw new Error("No recipe found");
      const savedRecipe = await saveRecipe(parsed);
      if (savedRecipe) { setSelected(normalize(savedRecipe)); setJustScanned(true); }
      showToast("Recipe scanned — please review for accuracy before using.");
    } catch (err) {
      const msg = err.message?.includes("No recipe")
        ? "No recipe found in those photos. Try clearer images."
        : "Couldn't read that image. Try a brighter, less cropped photo.";
      showToast(msg, "err");
    } finally { setUploading(false); e.target.value=""; }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setSelected(null);
    setTab("Recipes");
  };

  const handleDeleteRecipe = async (recipe) => {
    const { error } = await supabase.from("recipes").delete().eq("id", recipe.id);
    if (!error) {
      setRecipes(prev => prev.filter(r => r.id !== recipe.id));
      setDeletingRecipe(null);
      setSelected(null);
      showToast("Recipe deleted");
    } else { showToast("Couldn't delete recipe. Try again.", "err"); }
  };

  const handleUpdateRecipe = async (recipeId, updates) => {
    const dbUpdates = {
      title: updates.title, category: updates.category, tags: updates.tags,
      servings: updates.servings, prep_time: updates.prepTime, cook_time: updates.cookTime,
      image: updates.image, ingredients: updates.ingredients, instructions: updates.instructions, notes: updates.notes,
    };
    const before = recipes.find(r => r.id === recipeId);
    if (before && (before.servings !== updates.servings || JSON.stringify(before.ingredients) !== JSON.stringify(updates.ingredients))) {
      Object.assign(dbUpdates, { calories: null, protein: null, carbs: null, fat: null });
    }
    const { data, error } = await supabase.from("recipes").update(dbUpdates).eq("id", recipeId).select();
    if (!error && data) {
      setRecipes(prev => prev.map(r => r.id === recipeId ? { ...data[0], prepTime: data[0].prep_time, cookTime: data[0].cook_time } : r));
      setEditingRecipe(null);
      if (selected && selected.id === recipeId) setSelected({ ...data[0], prepTime: data[0].prep_time, cookTime: data[0].cook_time });
      showToast("Recipe updated");
    } else { showToast("Couldn't update recipe. Try again.", "err"); }
  };

  const handlePhotoUpload = async (recipeId, file) => {
    if (!file || !user) return;
    setUploadingPhoto(true);
    try {
      const ext = file.name.split(".").pop();
      const fileName = `${user.id}/${recipeId}-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("recipe-photos").upload(fileName, file, { upsert: true });
      if (upErr) throw upErr;
      const { data: urlData } = supabase.storage.from("recipe-photos").getPublicUrl(fileName);
      const photoUrl = urlData.publicUrl;
      const { error: updErr } = await supabase.from("recipes").update({ photo_url: photoUrl }).eq("id", recipeId);
      if (updErr) throw updErr;
      setRecipes(prev => prev.map(r => r.id === recipeId ? { ...r, photo_url: photoUrl } : r));
      if (selected && selected.id === recipeId) setSelected(prev => ({ ...prev, photo_url: photoUrl }));
      showToast("Photo added");
    } catch (err) {
      console.error(err);
      showToast("Couldn't upload photo. Try again.", "err");
    } finally { setUploadingPhoto(false); }
  };

  const estimateMacros = async (recipeId) => {
    try {
      const res = await fetch("/api/macros", { method: "POST", headers: await authHeaders(), body: JSON.stringify({ recipeId }) });
      const data = await res.json();
      if (!res.ok) return showToast(data.error || "Couldn't estimate macros.", "err");
      setRecipes(prev => prev.map(r => r.id === recipeId ? { ...r, ...data } : r));
      setSelected(prev => prev && prev.id === recipeId ? { ...prev, ...data } : prev);
    } catch { showToast("Couldn't estimate macros.", "err"); }
  };

  const normalize = (r) => ({
    ...r,
    prepTime: r.prepTime || r.prep_time || "",
    cookTime: r.cookTime || r.cook_time || "",
    photo_url: r.photo_url || null,
  });

  // The free plan includes FREE_RECIPE_LIMIT recipes.
  const addRecipe = () => {
    if (!isPro && recipes.length >= FREE_RECIPE_LIMIT) return setShowUpgrade(true);
    fileRef.current?.click();
  };

  const openEbook = () => window.open(URL.createObjectURL(new Blob([makeEbook(user,recipes.map(normalize))],{type:"text/html"})),"_blank");

  const filtered = recipes.map(normalize).filter(r => {
    const mc = cat==="All" || r.category===cat;
    const mq = !search || r.title?.toLowerCase().includes(search.toLowerCase()) || r.tags?.some(t=>t?.toLowerCase().includes(search.toLowerCase()));
    return mc && mq;
  });

  if (loadingAuth) return (
    <>
      <style>{CSS}</style>
      <div style={{minHeight:"100vh",background:B.bg,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:20}}>
        <SprigMark size={48}/>
        <div style={{color:B.soft}}>Loading Gathered…</div>
      </div>
    </>
  );

  if (!session) return <AuthScreen onAuth={loadUser}/>;

  const meta = (r) => [r.prepTime && `${r.prepTime} prep`, r.servings && `Serves ${r.servings}`].filter(Boolean).join(" · ") || r.category;
  const chip = (on) => ({flex:"0 0 auto",minHeight:40,padding:"0 18px",borderRadius:20,border:0,fontWeight:700,fontSize:"0.9rem",cursor:"pointer",background:on?B.accent:B.chip,color:on?"#FFFFFF":B.ink});
  const row = {width:"100%",minHeight:52,textAlign:"left",padding:"0 20px",background:B.card,border:0,borderRadius:18,fontSize:"1rem",fontWeight:700,color:B.ink,cursor:"pointer"};
  const navBtn = (name) => (
    <button key={name} onClick={()=>setTab(name)} aria-current={tab===name?"page":undefined} style={{width:"100%",minHeight:48,border:0,background:"none",fontSize:"0.85rem",fontWeight:tab===name?700:500,color:tab===name?B.accent:B.soft,cursor:"pointer"}}>{name}</button>
  );

  return (
    <>
      <style>{CSS}</style>
      <div style={{minHeight:"100dvh",background:B.bg,color:B.ink}}>
        <main style={{maxWidth:900,margin:"0 auto",padding:"calc(env(safe-area-inset-top,0px) + 16px) 20px 120px"}}>
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:14}}>
            <SprigMark size={16}/>
            <span style={{fontFamily:SERIF,fontSize:"1.15rem",color:B.wordmark}}>{APP_NAME}</span>
          </div>

          {tab==="Recipes" && (
            <>
              <h1 style={{fontFamily:SERIF,fontWeight:500,fontSize:"2rem",marginBottom:12}}>My recipes</h1>
              <input aria-label="Search recipes" style={{width:"100%",minHeight:48,padding:"0 20px",background:B.card,border:`1px solid ${B.line}`,borderRadius:24,fontSize:"1rem",color:B.ink,outline:"none"}} placeholder="Search recipes or tags" value={search} onChange={e=>setSearch(e.target.value)}/>
              <div style={{display:"flex",gap:8,overflowX:"auto",padding:"12px 0 16px"}}>
                {CATEGORIES.map(c=><button key={c} onClick={()=>setCat(c)} style={chip(cat===c)}>{c}</button>)}
              </div>
              {loadingRecipes ? (
                <div style={{textAlign:"center",padding:"60px 20px",color:B.soft}}>Loading your recipes…</div>
              ) : filtered.length===0 ? (
                <div style={{textAlign:"center",padding:"48px 24px",background:B.card,borderRadius:22}}>
                  <div style={{fontFamily:SERIF,fontSize:"1.4rem",marginBottom:8}}>{recipes.length ? "No matches" : "Nothing gathered yet"}</div>
                  <div style={{color:B.soft}}>{recipes.length ? "Try another word or category." : "Tap + to scan your first recipe."}</div>
                </div>
              ) : (
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(160px,1fr))",gap:14}}>
                  {filtered.map(r=>(
                    <button key={r.id} onClick={()=>setSelected(normalize(r))} style={{textAlign:"left",background:B.card,border:0,borderRadius:22,overflow:"hidden",cursor:"pointer",padding:0,color:B.ink,boxShadow:"0 4px 16px rgba(59,51,44,0.07)"}}>
                      <div style={{height:120,background:r.photo_url?`url(${r.photo_url}) center/cover`:B.chip,display:"flex",alignItems:"center",justifyContent:"center",fontSize:"2.8rem"}}>
                        {!r.photo_url && r.image}
                      </div>
                      <div style={{padding:"12px 14px 14px"}}>
                        <div style={{fontFamily:SERIF,fontSize:"1.05rem",lineHeight:1.25,marginBottom:4}}>{r.title}</div>
                        <div style={{fontSize:"0.8rem",color:B.soft}}>{meta(r)}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {tab==="Plan" && !isPro && <ProOnly title="Meal plan" text="Plan your week and get one grocery list built from your recipes." onUpgrade={()=>setShowUpgrade(true)}/>}
          {tab==="Macros" && !isPro && <ProOnly title="Macros" text="Estimated calories, protein, carbs and fat for your recipes and planned meals." onUpgrade={()=>setShowUpgrade(true)}/>}

          {tab==="Plan" && isPro && <PlanTab supabase={supabase} recipes={recipes.map(normalize)} onOpen={setSelected} showToast={showToast}/>}

          {tab==="Macros" && isPro && <MacrosTab supabase={supabase} recipes={recipes.map(normalize)} onEstimate={estimateMacros} showToast={showToast}/>}

          {tab==="Profile" && (
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              <h1 style={{fontFamily:SERIF,fontWeight:500,fontSize:"2rem"}}>{user?.name}</h1>
              <div style={{color:B.soft,marginBottom:8}}>
                {isPro ? "Pro" : "Free"} · {recipes.length}{!isPro?` of ${FREE_RECIPE_LIMIT}`:""} recipe{recipes.length!==1 || !isPro?"s":""}
              </div>
              <button style={row} onClick={()=>setShareTarget({collection:true})} disabled={recipes.length===0}>Share my collection</button>
              <button style={row} onClick={openEbook} disabled={recipes.length===0}>Make my ebook</button>
              {isPro
                ? <button style={row} onClick={handleManageBilling}>Manage billing</button>
                : <button style={{...row,background:B.accent,color:"#FFFFFF"}} onClick={()=>setShowUpgrade(true)}>Upgrade to Pro</button>}
              <button style={{...row,background:"none",color:B.soft}} onClick={handleSignOut}>Sign out</button>
            </div>
          )}
        </main>

        <div role="navigation" className="app-tabs" style={{position:"fixed",left:0,right:0,bottom:0,zIndex:40,display:"grid",gridTemplateColumns:"repeat(5,1fr)",justifyItems:"center",alignItems:"center",padding:"8px 8px calc(env(safe-area-inset-bottom,0px) + 10px)",background:B.card,borderTop:`1px solid ${B.line}`}}>
          {navBtn("Profile")}
          {navBtn("Recipes")}
          <button aria-label="Add recipe" onClick={addRecipe} disabled={uploading} style={{width:60,height:60,borderRadius:30,border:0,background:B.accent,color:"#FFFFFF",fontSize:30,cursor:"pointer"}}>{uploading?"…":"+"}</button>
          {navBtn("Plan")}
          {navBtn("Macros")}
        </div>
        <input type="file" accept="image/*" multiple ref={fileRef} style={{display:"none"}} onChange={handleUpload}/>
        {uploading && (
          <div role="status" style={{position:"fixed",left:20,right:20,bottom:104,maxWidth:420,margin:"0 auto",zIndex:45,background:B.ink,color:B.bg,borderRadius:18,padding:"14px 18px",textAlign:"center"}}>Scanning your recipe…</div>
        )}
      </div>

      {selected && <RecipeModal
        key={selected.id}
        recipe={selected}
        onClose={()=>{setSelected(null); setServingMultiplier(1); setJustScanned(false);}}
        onShare={r=>setShareTarget({recipe:r})}
        onEdit={r=>{ setEditingRecipe(r); setJustScanned(false); }}
        onPhotoUpload={handlePhotoUpload}
        servingMultiplier={servingMultiplier}
        setServingMultiplier={setServingMultiplier}
        scaleIngredient={scaleIngredient}
        uploadingPhoto={uploadingPhoto}
        justScanned={justScanned}
        onDismissScanNotice={()=>setJustScanned(false)}
        onEstimate={estimateMacros}
        isPro={isPro}
      />}
      {editingRecipe && <EditRecipeModal recipe={editingRecipe} onClose={()=>setEditingRecipe(null)} onSave={handleUpdateRecipe} onDelete={r=>{ setEditingRecipe(null); setDeletingRecipe(r); }}/>}
      {deletingRecipe && <DeleteRecipeModal recipe={deletingRecipe} onClose={()=>setDeletingRecipe(null)} onConfirm={handleDeleteRecipe}/>}
      {shareTarget && <ShareModal recipe={shareTarget.recipe||null} user={user} allRecipes={recipes.map(normalize)} onClose={()=>setShareTarget(null)}/>}
      {toast && (
        <div role="status" style={{position:"fixed",bottom:104,left:20,right:20,maxWidth:420,margin:"0 auto",background:toast.type==="err"?"#8C2F1C":B.ink,color:"#FFFFFF",padding:"14px 18px",borderRadius:18,fontSize:"0.9rem",fontWeight:700,textAlign:"center",zIndex:999,animation:"fadeUp 0.3s ease"}}>
          {toast.msg}
        </div>
      )}
      {showUpgrade && <UpgradeModal onClose={()=>setShowUpgrade(false)} onUpgrade={handleUpgrade} recipeCount={recipes.length}/>}
    </>
  );
}

// ─── STYLES ───────────────────────────────────────────────────────────────────
const LS = {
  lbl:{ display:"block",fontSize:"0.65rem",letterSpacing:"0.22em",textTransform:"uppercase",color:"#6F6359",marginBottom:10 },
  inp:{ width:"100%",padding:"14px 18px",background:"#EDE2D1",border:"1px solid #EDE2D1",borderRadius:14,fontSize:"1rem",color:"#3B332C",outline:"none",marginBottom:20,fontFamily:"'Nunito Sans',sans-serif",transition:"border-color 0.2s" },
  btn:{ width:"100%",padding:"15px",background:"#A4502F",color:"#FFFFFF",border:"none",borderRadius:14,fontSize:"0.82rem",fontWeight:600,letterSpacing:"0.14em",textTransform:"uppercase",cursor:"pointer",fontFamily:"'Nunito Sans',sans-serif",transition:"opacity 0.2s" },
};

const S = {
  overlay:{ position:"fixed",inset:0,background:"rgba(59,51,44,0.55)",zIndex:100,display:"flex",alignItems:"center",justifyContent:"center",padding:24,backdropFilter:"blur(8px)" },
  shareBox:{ background:"#FFFDF9",border:"1px solid #EDE2D1",borderRadius:18,maxWidth:480,width:"100%",overflow:"hidden",animation:"fadeUp 0.25s ease" },
  recipeModal:{ background:"#FFFDF9",border:"1px solid #EDE2D1",borderRadius:18,maxWidth:680,width:"100%",maxHeight:"88vh",overflow:"hidden",display:"flex",flexDirection:"column",animation:"fadeUp 0.25s ease" },
  modalTopBar:{ display:"flex",justifyContent:"space-between",alignItems:"center",padding:"20px 24px",borderBottom:"1px solid #EDE2D1" },
  modalHeading:{ fontFamily:"'Fraunces',Georgia,serif",fontSize:"1.3rem",color:"#3B332C" },
  xBtn:{ background:"none",border:"none",color:"#6F6359",cursor:"pointer",fontSize:"1rem",padding:4 },
  goldBtn:{ flex:1,padding:"12px 0",background:"#A4502F",color:"#FFFFFF",border:"none",borderRadius:18,fontWeight:600,fontSize:"0.78rem",letterSpacing:"0.1em",textTransform:"uppercase",cursor:"pointer",fontFamily:"'Nunito Sans',sans-serif" },
  goldBtnSm:{ padding:"8px 18px",background:"#A4502F",color:"#FFFFFF",border:"none",borderRadius:18,fontSize:"0.72rem",fontWeight:600,letterSpacing:"0.1em",textTransform:"uppercase",cursor:"pointer",fontFamily:"'Nunito Sans',sans-serif" },
  outlineBtn:{ flex:1,padding:"12px 0",background:"none",color:"#6F6359",border:"1px solid #EDE2D1",borderRadius:18,fontSize:"0.78rem",letterSpacing:"0.08em",cursor:"pointer",fontFamily:"'Nunito Sans',sans-serif",transition:"all 0.2s" },
  secLabel:{ fontSize:"0.6rem",letterSpacing:"0.3em",textTransform:"uppercase",color:"#A4502F",marginBottom:14,paddingBottom:10,borderBottom:"1px solid #EDE2D1" },
};

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Fraunces:wght@400;500&family=Nunito+Sans:wght@300;400;500;700&display=swap');
  * { box-sizing:border-box; margin:0; padding:0; }
  body { font-family:'Nunito Sans',sans-serif; background:#FBF6EE; }
  input, button, select, textarea { font-family:'Nunito Sans',sans-serif; }
  button:disabled { opacity:0.5; }
  .app-tabs button:disabled { opacity:1; }
  @keyframes spin { to { transform:rotate(360deg); } }
  @keyframes fadeUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
`;
