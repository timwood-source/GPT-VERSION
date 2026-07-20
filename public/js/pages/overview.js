import { store, subscribe, refreshHubData, lastUpdatedLabel } from "../store.js";
import { escapeHtml, setLoading, setError, renderList, priorityBadge, statusPill, attachmentStrip, humanDateTime, compactText, icon } from "../ui.js";

export function renderOverview(mount) {
  mount.innerHTML = `
    <section class="hero">
      <img src="/assets/phs-campus-aerial.jpg" alt="Aerial view of the Pembroke Hill campus" class="hero-image" loading="eager" />
      <div class="hero-copy">
        <p class="eyebrow">Security operations · Ward Parkway &amp; Wornall</p>
        <h2>One clear view of the day.</h2>
        <p>Log activity, file incident reports, manage issued equipment, and keep both campuses aligned.</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="#/incidents?mode=daily">${icon("activity")} Log daily activity</a>
          <a class="btn btn-secondary" href="#/incidents?mode=incident">${icon("report")} File incident report</a>
        </div>
      </div>
    </section>

    <section class="kpi-grid" aria-label="Current operational indicators">
      ${kpi("key", "Keys & equipment out", "kpiKeysOut", "Outstanding physical assets")}
      ${kpi("passdown", "Flagged pass-downs", "kpiPassdown", "Needs action or awareness")}
      ${kpi("bolo", "Active B.O.L.O.s", "kpiBolos", "Current team advisories")}
      ${kpi("checklist", "Pending approvals", "kpiPending", "Reports awaiting supervisor review")}
    </section>

    <div class="section-heading">
      <div><p class="widget-kicker">Quick actions</p><h3>Start the right workflow</h3></div>
    </div>
    <section class="quick-actions-grid" aria-label="Quick actions">
      ${actionCard("#/incidents?mode=daily", "activity", "Daily Activity", "Fast entry for patrols, door checks, assists, events, and routine observations.")}
      ${actionCard("#/incidents?mode=incident", "alert", "Incident Report", "Formal documentation with priority, narrative, people involved, and attachments.")}
      ${actionCard("#/keys", "key", "Keys & Equipment", "Issue or return keys, cards, radios, and other accountable equipment.")}
      ${actionCard("#/bolos", "bolo", "Post B.O.L.O.", "Share an active advisory with the security team.")}
    </section>

    <div class="section-heading">
      <div><p class="widget-kicker">Current picture</p><h3>Shift summary</h3></div>
      <span class="muted" id="heroUpdated">${escapeHtml(lastUpdatedLabel())}</span>
    </div>
    <section class="content-grid">
      <article class="shift-card span-4"><span>Primary focus</span><strong id="focusLine">Loading…</strong></article>
      <article class="shift-card span-4"><span>Follow-up load</span><strong id="followupLine">Loading…</strong></article>
      <article class="shift-card span-4"><span>Last refresh</span><strong id="refreshLine">${escapeHtml(lastUpdatedLabel())}</strong></article>
    </section>

    <div class="section-heading"><div><p class="widget-kicker">Live records</p><h3>Operational activity</h3></div></div>
    <section class="content-grid">
      <article class="widget span-4"><div class="widget-head"><h3>Keys &amp; equipment out</h3><a href="#/keys">Open full view</a></div><div id="keysOutWidget" class="widget-body"></div></article>
      <article class="widget span-4"><div class="widget-head"><h3>Recent daily activity</h3><a href="#/incidents?mode=daily">Log entry</a></div><div id="activityWidget" class="widget-body"></div></article>
      <article class="widget span-4"><div class="widget-head"><h3>Active B.O.L.O.s</h3><a href="#/bolos">Open board</a></div><div id="boloWidget" class="widget-body"></div></article>
      <article class="widget span-6"><div class="widget-head"><h3>Pass-down</h3><a href="#/passdown">All entries</a></div><div id="passdownWidget" class="widget-body"></div></article>
      <article class="widget span-6"><div class="widget-head"><h3>Open reports</h3><a href="#/incidents?mode=incident">File a report</a></div><div id="reportsWidget" class="widget-body"></div></article>
    </section>`;

  const unsubscribe = subscribe(() => {
    if (!document.getElementById("keysOutWidget")) { unsubscribe(); return; }
    paint();
  });
  mount.addEventListener("click", (event) => { if (event.target.matches("[data-retry]")) refreshHubData(); });
  paint();
}

function kpi(iconName, label, id, help) {
  return `<article class="kpi-card kpi-card--icon"><span class="kpi-icon">${icon(iconName)}</span><div class="kpi-copy"><span class="kpi-label">${escapeHtml(label)}</span><strong class="kpi-value" id="${id}">–</strong><span class="kpi-help">${escapeHtml(help)}</span></div></article>`;
}
function actionCard(href, iconName, title, text) {
  return `<a class="action-card" href="${escapeHtml(href)}"><span class="action-icon">${icon(iconName)}</span><span class="action-arrow">${icon("arrow")}</span><strong>${escapeHtml(title)}</strong><span>${escapeHtml(text)}</span></a>`;
}

function paint() {
  const keysNode = document.getElementById("keysOutWidget");
  const activityNode = document.getElementById("activityWidget");
  const passdownNode = document.getElementById("passdownWidget");
  const boloNode = document.getElementById("boloWidget");
  const reportsNode = document.getElementById("reportsWidget");
  setText("heroUpdated", lastUpdatedLabel()); setText("refreshLine", lastUpdatedLabel());
  if (store.hubStatus === "loading" && !store.hubData) { [keysNode,activityNode,passdownNode,boloNode,reportsNode].forEach((n)=>setLoading(n)); return; }
  if (store.hubStatus === "error" && !store.hubData) { [keysNode,activityNode,passdownNode,boloNode,reportsNode].forEach((n)=>setError(n,store.hubError,"hub")); return; }

  const data=store.hubData||{};
  const keys=data.keysAndEquipmentOut||[], passdown=data.passdownEntries||[], bolos=data.activeBolos||[], reports=data.openReports||[];
  const pending=data.pendingApprovalReports||reports.filter((item)=>String(item.approvalStatus||"").toLowerCase()==="pending"||String(item.status||"").toLowerCase()==="pending approval");
  const activity=data.recentDailyActivity||data.dailyActivityEntries||[];
  const flagged=passdown.filter((item)=>item.flagged), urgent=reports.filter((item)=>["urgent","high"].includes(String(item.priority||"").toLowerCase()));
  setText("kpiKeysOut",keys.length); setText("kpiPassdown",flagged.length); setText("kpiBolos",bolos.length); setText("kpiPending",pending.length);
  setText("focusLine",urgent.length?`${urgent.length} urgent/high report${urgent.length===1?"":"s"}`:bolos.length?`${bolos.length} active B.O.L.O.${bolos.length===1?"":"s"}`:"No critical items open");
  const watch=flagged.length+keys.length+reports.length; setText("followupLine",`${watch} item${watch===1?"":"s"} to watch`);

  renderList(keysNode,keys.slice(0,5),(item)=>`<article class="record-card"><div class="record-card-head"><strong>${escapeHtml(item.keyName||"Issued item")}</strong><span class="form-code">${escapeHtml(item.checkoutId||"")}</span></div><p>${escapeHtml(item.vendorEmployee||"Unknown recipient")} · ${escapeHtml(item.vendorCompany||"Unknown company")}</p><div class="record-meta"><span>Issued ${escapeHtml(item.timeOfIssueDisplay||item.timeOfIssue||"")}</span></div></article>`,"No keys or equipment currently out.");
  renderList(activityNode,activity.slice(0,6),(item)=>`<article class="record-card"><div class="record-card-head"><strong>${escapeHtml(item.activityType||"Activity")}</strong><span class="form-code">${escapeHtml(item.activityId||"")}</span></div><p>${escapeHtml(item.location||item.campus||"")}${item.notes?" · "+escapeHtml(compactText(item.notes,130)):""}</p><div class="record-meta"><span>${escapeHtml(item.occurrenceDisplay||humanDateTime(item.timestampDisplay||item.timestamp)||"")}</span><span>${escapeHtml(item.officer||"")}</span></div></article>`,"No recent daily activity entries.");
  renderList(passdownNode,passdown.slice(0,6),(item)=>`<article class="record-card"><div class="record-card-head"><strong>${escapeHtml(item.shift||"Shift")}</strong>${item.flagged?'<span class="badge badge-flagged">Flagged</span>':""}</div><p>${escapeHtml(compactText(item.notes||"",180))}</p><div class="record-meta"><span>${escapeHtml(item.timestampDisplay||humanDateTime(item.timestamp)||"")}</span><span>${escapeHtml(item.officer||"")}</span></div></article>`,"No recent pass-down entries.");
  renderList(boloNode,bolos.slice(0,6),(item)=>`<article class="record-card"><div class="record-card-head"><strong>${escapeHtml(item.subject||item.type||"B.O.L.O.")}</strong><span class="badge badge-urgent">Active</span></div><p>${escapeHtml(compactText(item.details||"",160))}</p>${attachmentStrip(item.attachments)}</article>`,"No active B.O.L.O.s.");
  renderList(reportsNode,reports.slice(0,8),(item)=>`<article class="record-card"><div class="record-card-head"><strong>${escapeHtml(item.reportType||"Report")} <span class="form-code">${escapeHtml(item.reportId||"")}</span></strong>${statusPill(item.status||"Pending Approval")}</div><div class="record-meta">${priorityBadge(item.priority)}<span>${escapeHtml(item.campus||"")}</span>${item.location?`<span>${escapeHtml(item.location)}</span>`:""}${item.occurrenceDisplay?`<span>${escapeHtml(item.occurrenceDisplay)}</span>`:""}${Array.isArray(item.peopleInvolved)&&item.peopleInvolved.length?`<span>${item.peopleInvolved.length} involved</span>`:""}</div><p>${escapeHtml(compactText(item.summary||"",200))}</p>${attachmentStrip(item.attachments)}</article>`,"No open reports.");
}
function setText(id,value){const node=document.getElementById(id);if(node)node.textContent=String(value)}
