// tenancyBits.jsx — the list of queued operations, shared by Provisioning and Migrations.
import React from "react";
import {C, Mono} from "./opsBits.jsx";
import {Pill, Code} from "./fleetBits.jsx";
import {Rows, Two} from "./patterns.jsx";
import {PagedBody} from "./auditBits.jsx";
import {formatDateTime, timeAgo} from "../domain/time.js";
import {operationStatus, operationKind} from "../domain/tenancy.js";

const OP_GRID = "86px 92px minmax(130px,1.1fr) minmax(130px,1.2fr) minmax(110px,0.9fr) minmax(96px,0.8fr)";
const When = ({iso, empty = ""}) => <span className="fl-nw" title={formatDateTime(iso)}><Mono size={10.5} color={C.muted}>{timeAgo(iso) || empty}</Mono></span>;

// One row per operation, most recently requested first. A failed one shows the database's own message under it.
export function OperationRows({paged, empty = "No operation has been queued yet."}) {
  return (
    <PagedBody paged={paged} what="operations" empty={empty}>
      {items => (
        <Rows grid={OP_GRID} gap={10} items={items} keyOf={o => o.id}
          cols={[{label: "Kind"}, {label: "Status"}, {label: "Organization"}, {label: "Step"}, {label: "Requested"}, {label: "Finished"}]}
          tone={o => (o.status === "FAILED" ? "crit" : null)}
          cells={o => {
            const st = operationStatus(o.status);
            return [
              <Code>{operationKind(o.kind)}</Code>,
              <Pill tone={st.tone} dot={o.status === "RUNNING" || o.status === "QUEUED"} pulse={o.status === "RUNNING"}>{st.label}</Pill>,
              <Two a={o.organization || "No organization"} b={o.ring == null ? "" : `Ring ${o.ring}`}/>,
              <Two a={o.step || (o.status === "QUEUED" ? "Waiting for the runner" : "Not started")} b={`${o.filesApplied} ${o.filesApplied === 1 ? "file" : "files"} applied`}/>,
              <div style={{minWidth: 0}}><When iso={o.requestedAt}/><div className="fl-nw" style={{fontSize: 10.5, color: C.muted}}>{o.requestedBy}</div></div>,
              <When iso={o.finishedAt} empty={o.startedAt ? "still running" : "Not yet"}/>,
            ];
          }}
          sub={o => (o.error ? <div style={{fontSize: 11, color: C.redInk, lineHeight: 1.45, overflowWrap: "anywhere"}}><Mono size={10.5} color={C.redInk}>{o.error}</Mono></div> : null)}
        />
      )}
    </PagedBody>
  );
}
