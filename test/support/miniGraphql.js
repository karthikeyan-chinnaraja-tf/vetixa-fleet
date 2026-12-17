// miniGraphql.js — just enough GraphQL to check Fleet's queries against the admin API's SDL without a backend:
// parse the SDL, validate an operation and its variables against it, and answer it from fixture data, returning
// only the fields that were asked for. No fragments, aliases or directives: Fleet's queries use none.
// Test support only. It is never part of the app bundle.

function tokenize(src) {
  const tokens = [];
  const re = /\s+|,|#[^\n]*|"""[\s\S]*?"""|"(?:[^"\\]|\\.)*"|\.\.\.|[{}()\[\]:!$=|@]|-?\d+(?:\.\d+)?|[_A-Za-z][_0-9A-Za-z]*/gy;
  let m;
  let last = 0;
  while ((m = re.exec(src))) {
    last = re.lastIndex;
    const t = m[0];
    if (/^\s/.test(t) || t === "," || t[0] === "#") continue;
    if (t.startsWith('"""')) { tokens.push({kind: "doc"}); continue; }
    if (t[0] === '"') tokens.push({kind: "string", value: JSON.parse(t)});
    else if (/^-?\d/.test(t)) tokens.push({kind: "number", value: Number(t)});
    else if (/^[_A-Za-z]/.test(t)) tokens.push({kind: "name", value: t});
    else tokens.push({kind: t});
  }
  if (last !== src.length) throw new Error(`Cannot read GraphQL near: ${src.slice(last, last + 30)}`);
  return tokens;
}

function reader(tokens) {
  let i = 0;
  const r = {
    peek: () => tokens[i] || {kind: "end"},
    next: () => tokens[i++] || {kind: "end"},
    is: kind => r.peek().kind === kind,
    isName: value => r.peek().kind === "name" && (value === undefined || r.peek().value === value),
    take: kind => { if (!r.is(kind)) throw new Error(`Expected ${kind}, found ${JSON.stringify(r.peek())}`); return r.next(); },
    name: () => r.take("name").value,
    skipDocs: () => { while (r.is("doc") || r.is("string")) r.next(); },
  };
  return r;
}

function parseType(r) {
  let type;
  if (r.is("[")) { r.next(); type = {list: parseType(r)}; r.take("]"); }
  else type = {name: r.name()};
  if (r.is("!")) { r.next(); type.nonNull = true; }
  return type;
}
export const printType = t => (t.list ? `[${printType(t.list)}]` : t.name) + (t.nonNull ? "!" : "");
const named = t => (t.list ? named(t.list) : t.name);

const SCALARS = ["ID", "String", "Int", "Float", "Boolean", "AWSJSON", "AWSDateTime", "AWSDate"];

export function parseSchema(sdl) {
  const r = reader(tokenize(sdl));
  const schema = {types: {}, query: "Query", mutation: "Mutation"};
  for (;;) {
    r.skipDocs();
    if (r.is("end")) break;
    const keyword = r.name();
    if (keyword === "schema") {
      r.take("{");
      while (!r.is("}")) { const op = r.name(); r.take(":"); schema[op] = r.name(); }
      r.take("}");
    } else if (keyword === "scalar") {
      schema.types[r.name()] = {kind: "scalar"};
    } else if (keyword === "enum") {
      const name = r.name();
      const values = [];
      r.take("{");
      for (;;) { r.skipDocs(); if (r.is("}")) break; values.push(r.name()); }
      r.take("}");
      schema.types[name] = {kind: "enum", values};
    } else if (keyword === "type" || keyword === "input") {
      const name = r.name();
      const fields = {};
      r.take("{");
      for (;;) {
        r.skipDocs();
        if (r.is("}")) break;
        const field = r.name();
        const args = {};
        if (r.is("(")) {
          r.next();
          for (;;) { r.skipDocs(); if (r.is(")")) break; const arg = r.name(); r.take(":"); args[arg] = parseType(r); }
          r.take(")");
        }
        r.take(":");
        fields[field] = {type: parseType(r), args};
      }
      r.take("}");
      schema.types[name] = {kind: keyword, fields};
    } else throw new Error(`Unexpected ${keyword} in the SDL`);
  }
  return schema;
}

function parseValue(r) {
  const t = r.next();
  if (t.kind === "$") return {variable: r.name()};
  if (t.kind === "string" || t.kind === "number") return {value: t.value};
  if (t.kind === "name") return {value: t.value === "true" ? true : t.value === "false" ? false : t.value === "null" ? null : t.value};
  if (t.kind === "{") {
    const fields = {};
    while (!r.is("}")) { const k = r.name(); r.take(":"); fields[k] = parseValue(r); }
    r.take("}");
    return {object: fields};
  }
  throw new Error(`Unsupported value ${JSON.stringify(t)}`);
}

function parseSelections(r) {
  const out = [];
  r.take("{");
  while (!r.is("}")) {
    const sel = {name: r.name(), args: {}};
    if (r.is("(")) {
      r.next();
      while (!r.is(")")) { const arg = r.name(); r.take(":"); sel.args[arg] = parseValue(r); }
      r.take(")");
    }
    if (r.is("{")) sel.selections = parseSelections(r);
    out.push(sel);
  }
  r.take("}");
  return out;
}

export function parseOperation(document) {
  const r = reader(tokenize(document));
  const op = {kind: "query", name: null, variables: {}};
  if (r.isName("query") || r.isName("mutation")) {
    op.kind = r.name();
    if (r.is("name")) op.name = r.name();
    if (r.is("(")) {
      r.next();
      while (!r.is(")")) { r.take("$"); const v = r.name(); r.take(":"); op.variables[v] = parseType(r); }
      r.take(")");
    }
  }
  op.selections = parseSelections(r);
  if (!r.is("end")) throw new Error("Only one operation per document is supported");
  return op;
}

// A variable of type V may be used where type A is expected.
function fits(v, a) {
  if (a.nonNull && !v.nonNull) return false;
  if (!!v.list !== !!a.list) return false;
  return v.list ? fits(v.list, a.list) : v.name === a.name;
}

function checkInput(schema, type, value, path, problems) {
  if (value === null || value === undefined) { if (type.nonNull) problems.push(`${path} is required`); return; }
  if (type.list) { if (!Array.isArray(value)) problems.push(`${path} must be a list`); else value.forEach((v, i) => checkInput(schema, type.list, v, `${path}[${i}]`, problems)); return; }
  const def = schema.types[type.name];
  if (def && def.kind === "input") {
    if (typeof value !== "object" || Array.isArray(value)) { problems.push(`${path} must be an object`); return; }
    for (const key of Object.keys(value)) if (!def.fields[key]) problems.push(`${path}.${key} is not a field of ${type.name}`);
    for (const [key, f] of Object.entries(def.fields)) checkInput(schema, f.type, value[key], `${path}.${key}`, problems);
  } else if (def && def.kind === "enum") {
    if (!def.values.includes(value)) problems.push(`${path} must be one of ${def.values.join(", ")}`);
  } else if (type.name === "AWSJSON") {
    try { if (typeof value !== "string") throw new Error(); JSON.parse(value); } catch (e) { problems.push(`${path} must be a JSON-encoded string`); }
  } else if (type.name === "AWSDateTime") {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2}(:\d{2})?)$/.test(value)) problems.push(`${path} must be an ISO 8601 date-time with an offset`);
  } else if (type.name === "AWSDate") {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}(Z|[+-]\d{2}:\d{2}(:\d{2})?)?$/.test(value)) problems.push(`${path} must be a date like 2026-12-31`);
  } else if (type.name === "Float") {
    if (typeof value !== "number" || !Number.isFinite(value)) problems.push(`${path} must be a number`);
  } else if (type.name === "Int") {
    if (!Number.isInteger(value)) problems.push(`${path} must be an integer`);
  } else if (type.name === "Boolean") {
    if (typeof value !== "boolean") problems.push(`${path} must be a boolean`);
  } else if (["ID", "String"].includes(type.name)) {
    if (typeof value !== "string") problems.push(`${path} must be a string`);
  } else if (!SCALARS.includes(type.name)) problems.push(`${path}: unknown type ${type.name}`);
}

// Every problem with the operation itself: unknown fields and arguments, wrong variable types, missing selections.
export function validateOperation(schema, op) {
  const problems = [];
  const used = new Set();
  const walk = (typeName, selections, path) => {
    const def = schema.types[typeName];
    for (const sel of selections) {
      const here = `${path}.${sel.name}`;
      const field = def.fields[sel.name];
      if (!field) { problems.push(`${here}: no field ${sel.name} on ${typeName}`); continue; }
      for (const [arg, value] of Object.entries(sel.args)) {
        const argType = field.args[arg];
        if (!argType) { problems.push(`${here}: no argument ${arg}`); continue; }
        if (value.variable) {
          used.add(value.variable);
          const declared = op.variables[value.variable];
          if (!declared) problems.push(`${here}: $${value.variable} is not declared`);
          else if (!fits(declared, argType)) problems.push(`${here}: $${value.variable} is ${printType(declared)} but ${arg} is ${printType(argType)}`);
        }
      }
      for (const [arg, argType] of Object.entries(field.args)) if (argType.nonNull && !(arg in sel.args)) problems.push(`${here}: argument ${arg} is required`);
      const target = schema.types[named(field.type)];
      const composite = target && target.kind === "type";
      if (composite && !sel.selections) problems.push(`${here}: ${named(field.type)} needs a selection`);
      if (!composite && sel.selections) problems.push(`${here}: ${named(field.type)} has no fields to select`);
      if (composite && sel.selections) walk(named(field.type), sel.selections, here);
    }
  };
  const root = schema[op.kind];
  if (!schema.types[root]) problems.push(`The schema has no ${op.kind} type`);
  else walk(root, op.selections, op.kind);
  for (const v of Object.keys(op.variables)) if (!used.has(v)) problems.push(`$${v} is declared and never used`);
  return problems;
}

function project(schema, type, value, selections, path) {
  if (value === null || value === undefined) {
    if (type.nonNull) throw new Error(`The fixture has no value for non-null ${path}`);
    return null;
  }
  if (type.list) {
    if (!Array.isArray(value)) throw new Error(`The fixture for ${path} must be a list`);
    return value.map((v, i) => project(schema, type.list, v, selections, `${path}[${i}]`));
  }
  const def = schema.types[type.name];
  if (def && def.kind === "type") {
    const out = {};
    for (const sel of selections) out[sel.name] = project(schema, def.fields[sel.name].type, value[sel.name], sel.selections, `${path}.${sel.name}`);
    return out;
  }
  if (def && def.kind === "enum" && !def.values.includes(value)) throw new Error(`The fixture for ${path} is not a ${type.name}: ${value}`);
  return value;
}

const resolveValue = (node, variables) => {
  if ("variable" in node) return variables[node.variable];
  if ("object" in node) return Object.fromEntries(Object.entries(node.object).map(([k, v]) => [k, resolveValue(v, variables)]));
  return node.value;
};

// Answers one request the way a GraphQL server would: {data} or {errors: [{message}]}.
// resolvers: {Query: {field: args => value}, Mutation: {...}}. A resolver may throw {code, message} to refuse.
export function execute(schema, resolvers, document, variables = {}) {
  let op;
  try { op = parseOperation(document); } catch (e) { return {errors: [{message: `Syntax: ${e.message}`}]}; }
  const problems = validateOperation(schema, op);
  for (const [name, type] of Object.entries(op.variables)) checkInput(schema, type, variables[name], `$${name}`, problems);
  if (problems.length) return {errors: problems.map(message => ({message: `Validation: ${message}`}))};
  const rootName = schema[op.kind];
  const root = schema.types[rootName];
  const data = {};
  try {
    for (const sel of op.selections) {
      const resolver = (resolvers[rootName] || {})[sel.name];
      if (!resolver) throw new Error(`The fixtures have no resolver for ${rootName}.${sel.name}`);
      const args = Object.fromEntries(Object.entries(sel.args).map(([k, v]) => [k, resolveValue(v, variables)]));
      data[sel.name] = project(schema, root.fields[sel.name].type, resolver(args), sel.selections, sel.name);
    }
  } catch (e) {
    if (e && e.code) return {data: null, errors: [{message: JSON.stringify({code: e.code, message: e.message, details: e.details || null, requestId: e.requestId || "req_fixture"})}]};
    return {errors: [{message: `Fixture: ${e.message}`}]};
  }
  return {data};
}
