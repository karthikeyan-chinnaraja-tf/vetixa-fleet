// auditBits.jsx — the audit and data-access tables. Shared by Organization detail and Audit and access.
import React from "react";
import {C, Mono} from "./opsBits.jsx";
import {Pill, Code} from "./fleetBits.jsx";
import {Rows, Two} from "./patterns.jsx";
import {LoadingCard, ErrorCard, LoadMore} from "./remoteBits.jsx";
import {formatDateTime} from "../domain/time.js";

const AUDIT_GRID = "118px minmax(120px,1fr) minmax(140px,1.2fr) minmax(100px,0.9fr) minmax(120px,1.2fr) 64px";
const ACCESS_GRID = "118px minmax(120px,1fr) minmax(110px,1fr) minmax(100px,0.9fr) minmax(120px,1.2fr) 64px";

const When = ({iso}) => <span className="fl-nw"><Mono size={10.5} color={C.muted}>{formatDateTime(iso)}</Mono></span>;
const Result = ({ok}) => <Pill tone={ok ? "ok" : "crit"} dot={false}>{ok ? "ok" : "failed"}</Pill>;
const Quiet = ({children}) => <span className="fl-nw" style={{fontSize: 11, color: C.muted, minWidth: 0}}>{children}</span>;
const Line = ({children, title}) => <span className="fl-nw" title={title} style={{fontSize: 11.5, color: C.inkSoft, minWidth: 0}}>{children}</span>;

// The body of a paged list inside a card: loading, error, empty, or the rows with "Load more".
export function PagedBody({paged, what, empty, children}) {
  if (paged.status === "loading") return <div style={{padding: 10}}><LoadingCard what={what}/></div>;
  if (paged.status === "error") return <div style={{padding: 10}}><ErrorCard error={paged.error} what={what} onRetry={paged.reload}/></div>;
  return (
    <React.Fragment>
      {paged.items.length === 0 ? <div style={{padding: "12px 14px", fontSize: 12, color: C.muted}}>{empty}</div> : children(paged.items)}
      <LoadMore paged={paged} shown={paged.items.length}/>
    </React.Fragment>
  );
}

export function AuditEventRows({paged}) {
  return (
    <PagedBody paged={paged} what="the audit log" empty="No audit events match.">
      {items => (
        <Rows grid={AUDIT_GRID} items={items} keyOf={e => e.id} tone={e => (e.ok ? null : "crit")}
          cols={[{label: "When"}, {label: "Actor"}, {label: "Action"}, {label: "Clinic"}, {label: "Fields changed"}, {label: "Result", right: true}]}
          cells={e => [
            <When iso={e.occurredAt}/>,
            e.actor ? <Two a={e.actor} b={e.roles.join(", ")}/> : <Quiet>No actor recorded</Quiet>,
            <div style={{minWidth: 0}}>
              <div className="fl-nw"><Code>{e.action}</Code> <Mono size={11} color={C.inkSoft}>{e.table}</Mono></div>
              {(e.api || e.requestId) && <div className="fl-nw" title={e.requestId}><Mono size={10} color={C.muted}>{[e.api, e.requestId].filter(Boolean).join(" · ")}</Mono></div>}
            </div>,
            e.clinic ? <Line>{e.clinic}</Line> : <Quiet>Whole organization</Quiet>,
            e.fields.length ? <Line title={e.fields.join(", ")}><Mono size={10.5} color={C.inkSoft}>{e.fields.join(", ")}</Mono></Line> : <Quiet>None</Quiet>,
            <Result ok={e.ok}/>,
          ]}/>
      )}
    </PagedBody>
  );
}

export function DataAccessRows({paged}) {
  return (
    <PagedBody paged={paged} what="the data-access log" empty="No data-access events match.">
      {items => (
        <Rows grid={ACCESS_GRID} items={items} keyOf={e => e.id} tone={e => (e.ok ? null : "crit")}
          cols={[{label: "When"}, {label: "Actor"}, {label: "Record type"}, {label: "Clinic"}, {label: "Purpose"}, {label: "Result", right: true}]}
          cells={e => [
            <When iso={e.occurredAt}/>,
            e.actor ? <Line>{e.actor}</Line> : <Quiet>No actor recorded</Quiet>,
            <div className="fl-nw" style={{minWidth: 0}}>{e.access && <Code>{e.access}</Code>} <Mono size={11} color={C.inkSoft}>{e.entity}</Mono></div>,
            e.clinic ? <Line>{e.clinic}</Line> : <Quiet>Whole organization</Quiet>,
            e.purpose ? <Line title={e.purpose}>{e.purpose}</Line> : <Quiet>Not given</Quiet>,
            <Result ok={e.ok}/>,
          ]}/>
      )}
    </PagedBody>
  );
}
