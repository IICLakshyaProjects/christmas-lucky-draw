"use client";

import { useRef, useState } from "react";
import Snowfall from "@/components/Snowfall";
import { Participant, dupKey, newId, parseParticipants, toCsv } from "@/lib/participants";
import { useLuckyDrawStore } from "@/lib/store";

/* =====================================================================
   ADMIN PANEL — employees, settings and the winners log.
   The public draw screen lives at "/" and updates live from here.
   ===================================================================== */
export default function AdminPage() {
  const { loaded, participants, setParticipants, history, setHistory, settings, setSettings, eligible, wonIds, buBlocked } = useLuckyDrawStore();
  const [paste, setPaste] = useState("");
  const [form, setForm] = useState({ name: "", employeeId: "", businessUnit: "" });
  const [msg, setMsg] = useState<string>("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const fileRef = useRef<HTMLInputElement>(null);

  if (!loaded) return null;

  const addRows = (rows: Participant[], skippedBlank = 0) => {
    const seen = new Set(participants.map(dupKey));
    const fresh: Participant[] = [];
    let dups = 0;
    for (const r of rows) {
      const k = dupKey(r);
      if (seen.has(k)) { dups++; continue; }
      seen.add(k); fresh.push(r);
    }
    setParticipants((p) => [...p, ...fresh]);
    const extra = [dups && `${dups} duplicate(s) skipped`, skippedBlank && `${skippedBlank} row(s) without a name skipped`].filter(Boolean).join(", ");
    setMsg(`Added ${fresh.length} employee(s).${extra ? " " + extra + "." : ""}`);
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (/\.xlsx?$/i.test(f.name)) {
      setMsg("Excel files can't be read directly. In Excel use File → Save As → CSV, or copy the rows and paste them below.");
      return;
    }
    const { rows, skipped } = parseParticipants(await f.text());
    addRows(rows, skipped);
    if (fileRef.current) fileRef.current.value = "";
  };

  const filtered = participants.filter((p) =>
    `${p.name} ${p.employeeId} ${p.businessUnit}`.toLowerCase().includes(query.toLowerCase()),
  );

  // Only count selections that still exist (e.g. after "Clear all" or a change in another tab).
  const selectedIds = participants.filter((p) => selected.has(p.id)).map((p) => p.id);
  const allFilteredSelected = filtered.length > 0 && filtered.every((p) => selected.has(p.id));
  const toggleOne = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const toggleAllFiltered = () => setSelected((s) => {
    const n = new Set(s);
    filtered.forEach((p) => (allFilteredSelected ? n.delete(p.id) : n.add(p.id)));
    return n;
  });
  const deleteSelected = () => {
    if (!selectedIds.length || !confirm(`Delete ${selectedIds.length} selected employee(s)?`)) return;
    const del = new Set(selectedIds);
    setParticipants((all) => all.filter((p) => !del.has(p.id)));
    setSelected(new Set());
    setMsg(`Deleted ${del.size} employee(s).`);
  };

  const download = (name: string, text: string) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <main>
      <Snowfall count={50} />
      <div className="setup">
        <header className="setup-head">
          <div>
            <p className="eyebrow">✦ Admin panel ✦</p>
            <h1 className="title-sm">{settings.title}</h1>
          </div>
          <a className={`btn btn-gold btn-lg ${eligible.length === 0 ? "disabled" : ""}`} href="/" target="lucky-draw-screen">
            Open draw screen ↗
          </a>
        </header>

        <div className="grid">
          {/* ---- Draw settings ---- */}
          <section className="panel">
            <h2>Draw settings</h2>
            <label>Title on screen
              <input value={settings.title} onChange={(e) => setSettings((s) => ({ ...s, title: e.target.value }))} />
            </label>
            <label>Subtitle
              <input value={settings.subtitle} onChange={(e) => setSettings((s) => ({ ...s, subtitle: e.target.value }))} />
            </label>
            <div className="row">
              <span className="lbl">Winners per draw</span>
              <div className="seg">
                {[1, 2].map((n) => (
                  <button key={n} className={settings.winnerCount === n ? "on" : ""}
                    onClick={() => setSettings((s) => ({ ...s, winnerCount: n as 1 | 2 }))}>{n}</button>
                ))}
              </div>
            </div>
            <label className="check">
              <input type="checkbox" checked={settings.excludePrevious}
                onChange={(e) => setSettings((s) => ({ ...s, excludePrevious: e.target.checked }))} />
              Previous winners can&apos;t win again
            </label>
            <label className="check">
              <input type="checkbox" checked={settings.onePerBU}
                onChange={(e) => setSettings((s) => ({ ...s, onePerBU: e.target.checked }))} />
              One winner per business unit
            </label>
            <label className="check">
              <input type="checkbox" checked={settings.sound}
                onChange={(e) => setSettings((s) => ({ ...s, sound: e.target.checked }))} />
              Sound effects
            </label>
            <p className="hint">With &ldquo;One winner per business unit&rdquo; on, once someone wins, nobody else from their business unit can be drawn, and the two winners of a 2-winner draw are always from different units. Employees with no business unit are not restricted.</p>
            <p className="hint">Changes appear on the draw screen right away, even if it is open in another window.</p>
          </section>

          {/* ---- Add employees ---- */}
          <section className="panel">
            <h2>Add employees</h2>
            <p className="hint">Columns: <b>Name</b>, <b>Employee ID</b>, <b>Business Unit</b>. A header row is optional.</p>
            <div className="row gap">
              <button className="btn" onClick={() => fileRef.current?.click()}>Upload CSV</button>
              <button className="btn btn-ghost" onClick={() => download("participants-template.csv", "Name,Employee ID,Business Unit\nAnjali Menon,EMP1001,Finance\n")}>
                Download template
              </button>
              <input ref={fileRef} type="file" accept=".csv,.txt,.tsv,.xls,.xlsx" hidden onChange={(e) => onFile(e.target.files?.[0])} />
            </div>
            <textarea rows={4} placeholder={"Or paste rows copied from Excel / Google Sheets here…"} value={paste} onChange={(e) => setPaste(e.target.value)} />
            <button className="btn" disabled={!paste.trim()} onClick={() => { const r = parseParticipants(paste); addRows(r.rows, r.skipped); setPaste(""); }}>
              Add pasted rows
            </button>
            <form className="manual" onSubmit={(e) => {
              e.preventDefault();
              if (!form.name.trim()) return;
              addRows([{ id: newId(), name: form.name.trim(), employeeId: form.employeeId.trim(), businessUnit: form.businessUnit.trim() }]);
              setForm({ name: "", employeeId: "", businessUnit: "" });
            }}>
              <input placeholder="Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <input placeholder="Employee ID" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} />
              <input placeholder="Business Unit" value={form.businessUnit} onChange={(e) => setForm({ ...form, businessUnit: e.target.value })} />
              <button className="btn" type="submit">Add</button>
            </form>
            {msg && <p className="msg">{msg}</p>}
          </section>
        </div>

        {/* ---- Employee list ---- */}
        <section className="panel">
          <div className="row between">
            <h2>Employees <span className="count">{participants.length} total · {eligible.length} eligible</span></h2>
            <div className="row gap">
              <input className="search" placeholder="Search…" value={query} onChange={(e) => setQuery(e.target.value)} />
              {selectedIds.length > 0 && (
                <button className="btn btn-ghost" onClick={() => setSelected(new Set())}>Clear selection</button>
              )}
              <button className="btn btn-danger" disabled={!selectedIds.length} onClick={deleteSelected}>
                Delete selected{selectedIds.length ? ` (${selectedIds.length})` : ""}
              </button>
              <button className="btn btn-danger" disabled={!participants.length}
                onClick={() => { if (confirm("Remove ALL employees?")) { setParticipants([]); setSelected(new Set()); } }}>Clear all</button>
            </div>
          </div>
          {participants.length === 0 ? (
            <p className="empty">No employees yet. Upload a CSV, paste rows, or add names above.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr>
                  <th className="sel"><input type="checkbox" title={query ? "Select all search results" : "Select all"}
                    checked={allFilteredSelected} disabled={!filtered.length} onChange={toggleAllFiltered} /></th>
                  <th>#</th><th>Name</th><th>Employee ID</th><th>Business Unit</th><th></th>
                </tr></thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr key={p.id} className={`${wonIds.has(p.id) ? "won" : ""} ${!wonIds.has(p.id) && buBlocked(p) ? "blocked" : ""} ${selected.has(p.id) ? "picked" : ""}`}>
                      <td className="sel"><input type="checkbox" checked={selected.has(p.id)} onChange={() => toggleOne(p.id)} aria-label={`Select ${p.name}`} /></td>
                      <td>{participants.indexOf(p) + 1}</td>
                      <td>{p.name} {wonIds.has(p.id) ? <span className="tag">🏆 winner</span> : buBlocked(p) && <span className="tag muted">unit already won</span>}</td>
                      <td>{p.employeeId || "—"}</td>
                      <td>{p.businessUnit || "—"}</td>
                      <td><button className="x" title="Remove" onClick={() => setParticipants((all) => all.filter((x) => x.id !== p.id))}>✕</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* ---- Winner history ---- */}
        <section className="panel">
          <div className="row between">
            <h2>Winners log <span className="count">{history.length} draw(s)</span></h2>
            <div className="row gap">
              <button className="btn btn-ghost" disabled={!history.length} onClick={() => download("lucky-draw-winners.csv", toCsv(history))}>Export CSV</button>
              <button className="btn btn-danger" disabled={!history.length}
                onClick={() => confirm("Clear the winners log? Use this after a rehearsal, before the live event.") && setHistory([])}>
                Reset winners
              </button>
            </div>
          </div>
          {history.length === 0 ? <p className="empty">No draws yet.</p> : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Round</th><th>Time</th><th>Pool</th><th>Name</th><th>Employee ID</th><th>Business Unit</th></tr></thead>
                <tbody>
                  {history.flatMap((r) => r.winners.map((w) => (
                    <tr key={r.round + w.id}>
                      <td>{r.round}</td><td>{new Date(r.at).toLocaleTimeString()}</td><td>{r.poolSize}</td>
                      <td>{w.name}</td><td>{w.employeeId || "—"}</td><td>{w.businessUnit || "—"}</td>
                    </tr>
                  )))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <p className="foot">Winners are chosen with the browser&apos;s cryptographically secure random generator. Data is kept only in this browser.</p>
      </div>
    </main>
  );
}
