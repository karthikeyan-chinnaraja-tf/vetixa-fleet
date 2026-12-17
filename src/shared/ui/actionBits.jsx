// actionBits.jsx — the parts of a change a Fleet person makes: fields, a reason form, what a refusal says,
// and a secret shown once.
import React from "react";
import {FONT_SANS, FONT_MONO, alpha} from "./designSystem.jsx";
import {C, Mono, btnTerra} from "./opsBits.jsx";
import {FI} from "./fleetBits.jsx";
import {btnSm} from "./patterns.jsx";
import {btnOff} from "./remoteBits.jsx";
import {actionProblem, reasonProblem, MIN_REASON} from "../domain/actions.js";

const label = {display: "block", fontSize: 10, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase", color: C.muted, marginBottom: 5};
const box = {
  width: "100%", boxSizing: "border-box", minWidth: 0, fontFamily: FONT_SANS, fontSize: 12, color: C.ink,
  background: C.bg, border: `1px solid ${C.line}`, borderRadius: 9, padding: "6px 10px", outline: "none",
};
export const btnRed = {...btnTerra, background: C.red, color: C.onAccent};
const hintStyle = {fontSize: 10.5, color: C.muted, marginTop: 4, lineHeight: 1.4};

// What the admin API said when it refused a change. FORBIDDEN with REAUTH_REQUIRED reads "Sign in again to do this".
export function ActionProblem({error}) {
  if (!error) return null;
  const p = actionProblem(error);
  return (
    <div role="alert" style={{display: "flex", alignItems: "flex-start", gap: 9, padding: "7px 10px", borderRadius: 9, background: alpha(C.red, "0d"), border: `1px solid ${alpha(C.red, "40")}`}}>
      <FI name="alert" size={14} color={C.redInk}/>
      <div style={{minWidth: 0}}>
        <div style={{fontSize: 12, fontWeight: 600, color: C.redInk}}>{p.title}</div>
        <div style={{fontSize: 11.5, color: C.inkSoft, marginTop: 2, lineHeight: 1.45, overflowWrap: "anywhere"}}>{p.text}</div>
        <div style={{marginTop: 3, overflowWrap: "anywhere"}}><Mono size={10} color={C.muted}>{p.code}{error.requestId ? ` · request ${error.requestId}` : ""}</Mono></div>
      </div>
    </div>
  );
}

// A change the API accepted.
export function DoneLine({children}) {
  return (
    <div role="status" style={{display: "flex", alignItems: "flex-start", gap: 8, fontSize: 11.5, color: C.inkSoft, lineHeight: 1.45}}>
      <FI name="check" size={13} color={C.sageDark} stroke={2.4}/><span style={{minWidth: 0}}>{children}</span>
    </div>
  );
}

// Says what the signed-in person's role cannot do here, so a missing button is not a mystery.
export function RoleLine({children}) {
  return (
    <div style={{display: "flex", alignItems: "flex-start", gap: 8, fontSize: 11, color: C.muted, lineHeight: 1.45}}>
      <FI name="key" size={12} color={C.muted}/><span style={{minWidth: 0}}>{children}</span>
    </div>
  );
}

// A controlled text input with a label, a hint and a problem under it.
export function TextField({id, label: text, value, onChange, placeholder, hint, problem, type = "text", mono, autoComplete = "off"}) {
  return (
    <div style={{minWidth: 0}}>
      <label htmlFor={id} style={label}>{text}</label>
      <input id={id} type={type} value={value} placeholder={placeholder} autoComplete={autoComplete} onChange={e => onChange(e.target.value)}
        aria-invalid={problem ? true : undefined} aria-describedby={hint || problem ? `${id}-hint` : undefined}
        style={{...box, height: 30, fontFamily: mono ? FONT_MONO : FONT_SANS, borderColor: problem ? alpha(C.red, "88") : C.line}}/>
      {(problem || hint) && <div id={`${id}-hint`} style={{...hintStyle, color: problem ? C.redInk : C.muted}}>{problem || hint}</div>}
    </div>
  );
}

export function ChoiceField({id, label: text, value, onChange, options, hint}) {
  return (
    <div style={{minWidth: 0}}>
      <label htmlFor={id} style={label}>{text}</label>
      <select id={id} value={value} onChange={e => onChange(e.target.value)} style={{...box, height: 30}}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {hint && <div style={hintStyle}>{hint}</div>}
    </div>
  );
}

export function NoteField({id, label: text, value, onChange, placeholder, hint, rows = 3}) {
  return (
    <div style={{minWidth: 0}}>
      <label htmlFor={id} style={label}>{text}</label>
      <textarea id={id} value={value} rows={rows} placeholder={placeholder} onChange={e => onChange(e.target.value)} style={{...box, resize: "vertical", lineHeight: 1.45}}/>
      {hint && <div style={hintStyle}>{hint}</div>}
    </div>
  );
}

// A change that needs a reason. The submit button stays off until the reason is long enough, and while it is sent.
// action is a useAction() state; onSubmit(reason) sends it.
export function ReasonForm({id, title, intro, submitLabel, danger, action, onSubmit, onCancel, children, ready = true}) {
  const [reason, setReason] = React.useState("");
  const problem = reasonProblem(reason);
  const running = action && action.status === "running";
  const off = !!problem || running || !ready;
  const n = reason.trim().length;
  return (
    <div style={{display: "flex", flexDirection: "column", gap: 9, padding: "9px 12px", background: C.cardAlt, border: `1px solid ${C.line}`, borderRadius: 10}}>
      {title && <div style={{fontSize: 12.5, fontWeight: 600}}>{title}</div>}
      {intro && <div style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.5}}>{intro}</div>}
      {children}
      <NoteField id={`${id}-reason`} label="Reason" value={reason} onChange={setReason} placeholder="Why, in a sentence. It goes to the Fleet audit log."
        hint={n < MIN_REASON ? `At least ${MIN_REASON} characters (${n} so far).` : "Saved with the change in the Fleet audit log."}/>
      {action && action.status === "error" && <ActionProblem error={action.error}/>}
      <div style={{display: "flex", gap: 8, flexWrap: "wrap"}}>
        <button type="button" disabled={off} onClick={() => onSubmit(reason.trim())} style={{...(danger ? btnRed : btnTerra), ...(off ? btnOff : null)}}>
          {running ? "Sending…" : submitLabel}
        </button>
        {onCancel && <button type="button" style={btnSm} onClick={onCancel}>Cancel</button>}
      </div>
    </div>
  );
}

// A temporary password: shown once, with a copy button. Fleet does not keep it.
export function OnceSecret({title, who, secret, onDismiss}) {
  const [copied, setCopied] = React.useState("idle");
  const copy = () => {
    try {
      const clip = typeof navigator !== "undefined" && navigator.clipboard;
      if (!clip || !clip.writeText) throw new Error("no clipboard");
      clip.writeText(secret).then(() => setCopied("done"), () => setCopied("failed"));
    } catch (e) { setCopied("failed"); }
  };
  return (
    <div style={{display: "flex", flexDirection: "column", gap: 8, padding: "10px 12px", borderRadius: 10, background: alpha(C.terraSoft, "22"), border: `1px solid ${C.terraSoft}`, borderLeft: `3px solid ${C.terra}`}}>
      <div style={{fontSize: 12.5, fontWeight: 600, color: C.terraInk}}>{title}</div>
      <div style={{fontSize: 11.5, color: C.inkSoft, lineHeight: 1.5}}>{who}</div>
      <div style={{display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap"}}>
        <code aria-label="Temporary password" style={{fontFamily: FONT_MONO, fontSize: 13, fontWeight: 700, color: C.ink, background: C.card, border: `1px solid ${C.line}`, borderRadius: 7, padding: "4px 9px", userSelect: "all", overflowWrap: "anywhere"}}>{secret}</code>
        <button type="button" style={btnSm} onClick={copy}><FI name="copy" size={12} color={C.inkSoft}/>{copied === "done" ? "Copied" : "Copy"}</button>
        {onDismiss && <button type="button" style={btnSm} onClick={onDismiss}>I have passed it on</button>}
      </div>
      {copied === "failed" && <div style={{fontSize: 11, color: C.inkSoft}}>This browser did not allow copying. Select the password and copy it.</div>}
      <div style={{fontSize: 11.5, fontWeight: 600, color: C.ink, lineHeight: 1.45}}>It will not be shown again. Fleet does not keep it; inviting again issues a new one.</div>
    </div>
  );
}
