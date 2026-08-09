"use client";

import { FormEvent, useEffect, useState } from "react";
import type { Assessment, AssessmentInput, HistoryItem, View } from "@/lib/types";

const blank: AssessmentInput = { vehicleYear: "", vehicleMake: "", vehicleModel: "", impactZone: "front-end", severity: "Moderate", listedParts: "" };
const historyKey = "blindspot-history-v1";

function viewCopy(view: View) {
  return view === "shop"
    ? { eyebrow: "Shop view", title: "Inspect and photograph these areas before submitting the estimate.", sub: "Capture evidence early to help prevent a second approval round." }
    : { eyebrow: "Insurer / adjuster view", title: "These areas may be underrepresented in this estimate.", sub: "Consider pre-authorizing inspection to avoid a slow re-approval cycle." };
}

export function BlindSpotApp() {
  const [input, setInput] = useState<AssessmentInput>(blank);
  const [view, setView] = useState<View>("shop");
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { try { setHistory(JSON.parse(localStorage.getItem(historyKey) || "[]")); } catch { localStorage.removeItem(historyKey); } }, []);
  const update = (key: keyof AssessmentInput, value: string) => setInput((current) => ({ ...current, [key]: value }));
  const saveHistory = (result: Assessment) => {
    const item: HistoryItem = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), input, assessment: result };
    const next = [item, ...history].slice(0, 8); setHistory(next); localStorage.setItem(historyKey, JSON.stringify(next));
  };
  async function submit(event: FormEvent) {
    event.preventDefault(); setError(""); setAssessment(null);
    if (!input.vehicleYear || !input.vehicleMake || !input.vehicleModel) { setError("Add the vehicle year, make, and model to run an assessment."); return; }
    setLoading(true);
    try {
      const response = await fetch("/api/assess", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
      const body = await response.json(); if (!response.ok) throw new Error(body.error || "Unable to generate an assessment.");
      setAssessment(body); saveHistory(body);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to generate an assessment."); }
    finally { setLoading(false); }
  }
  const copy = viewCopy(view);
  return <main>
    <nav><a className="brand" href="#top"><span>◉</span> BlindSpot</a><p>Collision estimate intelligence</p><a href="#history" className="history-link">Assessment history <span>↓</span></a></nav>
    <section className="hero" id="top"><div><p className="kicker">Decision support for collision repair</p><h1>See the damage<br /><em>before</em> it slows you down.</h1><p className="hero-copy">BlindSpot surfaces likely hidden damage before disassembly—so shops and insurers can reduce supplements, re-inspections, and unnecessary cycle time.</p></div><div className="hero-aside"><span>THE PROBLEM</span><strong>Visible damage is only the first layer.</strong><p>Supplements create friction just when a repair should move forward.</p></div></section>
    <section className="workspace"><form onSubmit={submit} className="estimate-card"><div className="section-label"><span>01</span><div><h2>Estimate details</h2><p>Describe the visible loss.</p></div></div><div className="fields three"><label>Vehicle year<input inputMode="numeric" maxLength={4} placeholder="2022" value={input.vehicleYear} onChange={(e) => update("vehicleYear", e.target.value)} /></label><label>Make<input placeholder="Honda" value={input.vehicleMake} onChange={(e) => update("vehicleMake", e.target.value)} /></label><label>Model<input placeholder="Accord" value={input.vehicleModel} onChange={(e) => update("vehicleModel", e.target.value)} /></label></div><div className="fields two"><label>Point of impact<select value={input.impactZone} onChange={(e) => update("impactZone", e.target.value)}><option value="front-end">Front-end</option><option value="rear-end">Rear-end</option><option value="side/quarter panel">Side / quarter panel</option><option value="undercarriage">Undercarriage</option><option value="roof">Roof</option></select></label><label>Damage severity<div className="segmented">{["Minor", "Moderate", "Severe"].map((item) => <button type="button" className={input.severity === item ? "active" : ""} key={item} onClick={() => update("severity", item)}>{item}</button>)}</div></label></div><label>Parts already listed <span>Optional</span><textarea placeholder="e.g. bumper cover, grille, left headlamp" value={input.listedParts} onChange={(e) => update("listedParts", e.target.value)} /></label><div className="view-picker"><div><b>02 &nbsp; Perspective</b><p>Same analysis, tailored framing.</p></div><div className="toggle">{(["shop", "insurer"] as View[]).map((item) => <button type="button" key={item} className={view === item ? "selected" : ""} onClick={() => setView(item)}>{item === "shop" ? "Shop" : "Insurer / Adjuster"}</button>)}</div></div>{error && <p className="error" role="alert">{error}</p>}<button className="primary" disabled={loading}>{loading ? "Reviewing construction layers…" : "Surface likely blind spots →"}</button></form>
      <aside className="method-card"><p className="kicker">HOW IT WORKS</p><ol><li><span>1</span> Map the impact zone</li><li><span>2</span> Consider adjacent construction</li><li><span>3</span> Flag areas worth inspecting</li></ol><div className="honesty-mini"><b>Built for calibrated judgment.</b><p>BlindSpot is an LLM-powered prototype using general vehicle-construction knowledge—not historical claims outcomes.</p></div></aside>
    </section>
    {(loading || assessment) && <section className="results" aria-live="polite">{loading ? <div className="loading"><span className="pulse" /> Building a cautious assessment from the visible loss…</div> : assessment && <><div className="results-top"><div><p className="kicker">{copy.eyebrow}</p><h2>{copy.title}</h2><p>{copy.sub}</p></div><div className={`risk risk-${assessment.risk_level.toLowerCase()}`}><span>Supplement risk</span><strong>{assessment.risk_level}</strong></div></div><div className="prediction-list">{assessment.likely_parts.map((part, index) => <article className="prediction" key={`${part.part_name}-${index}`}><span className="rank">0{index + 1}</span><div><h3>{part.part_name}</h3><p>{part.reason}</p></div><span className={part.confidence.startsWith("Common") ? "confidence common" : "confidence possible"}>{part.confidence}</span></article>)}</div><div className="cycle"><span>⏱</span><div><b>Cycle-time watch</b><p>{assessment.cycle_time_note}</p></div></div><div className="honesty"><b>Important limitation</b><p>This assessment reasons from general vehicle-construction knowledge via an LLM. It is decision support—not a validated predictive model trained on real historical claims data. Verify findings through inspection and applicable repair procedures.</p></div></>}</section>}
    <section id="history" className="history"><div><p className="kicker">LOCAL HISTORY</p><h2>Recent assessments</h2><p>Stored only in this browser. No account required.</p></div>{history.length === 0 ? <div className="empty">Your completed assessments will appear here.</div> : <div className="history-list">{history.map((item) => <button key={item.id} onClick={() => { setInput(item.input); setAssessment(item.assessment); window.scrollTo({ top: document.querySelector(".results")?.getBoundingClientRect().top! + window.scrollY - 30, behavior: "smooth" }); }}><span>{new Date(item.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span><b>{item.input.vehicleYear} {item.input.vehicleMake} {item.input.vehicleModel}</b><small>{item.input.impactZone} · {item.assessment.risk_level} risk</small><i>View →</i></button>)}</div>}</section>
    <footer><span>BlindSpot</span><p>Pre-disassembly decision support for collision estimates.</p></footer>
  </main>;
}
