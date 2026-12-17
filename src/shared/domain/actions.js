// actions.js — rules for the changes a Fleet person makes: reasons, and what a refused change means.
export const MIN_REASON = 10;
export const MAX_REASON = 1000;

// The admin API refuses a reason under 10 characters once trimmed; the form says so first.
export function reasonProblem(text) {
  const n = String(text || "").trim().length;
  if (n < MIN_REASON) return `Give a reason of at least ${MIN_REASON} characters.`;
  if (n > MAX_REASON) return `Keep the reason under ${MAX_REASON.toLocaleString("en-IN")} characters.`;
  return null;
}

const reasonOf = error => (error && error.details && typeof error.details === "object" ? error.details.reason : null);
export const needsFreshSignIn = error => !!error && error.code === "FORBIDDEN" && reasonOf(error) === "REAUTH_REQUIRED";

// What a failed change says on screen: a title, the API's sentence, and the code for support.
export function actionProblem(error) {
  const code = (error && error.code) || "INTERNAL";
  const message = (error && error.message) || "Something went wrong.";
  if (needsFreshSignIn(error)) {
    return {title: "Sign in again to do this", text: "This change needs a sign-in from the last 15 minutes. Sign out, sign in again, then repeat it.", code};
  }
  if (code === "FORBIDDEN" && reasonOf(error) === "SECOND_PERSON_REQUIRED") return {title: "A second Engineer must decide this", text: message, code};
  if (code === "FORBIDDEN" && reasonOf(error) === "NOT_YOUR_SESSION") return {title: "Only the person who opened this session can use it", text: message, code};
  if (code === "FORBIDDEN" && reasonOf(error) === "SESSION_ENDED") return {title: "This support session has ended", text: message, code};
  if (code === "FORBIDDEN") return {title: "Your role does not allow this", text: message, code};
  if (code === "CONFLICT") return {title: "Not done", text: message, code};
  if (code === "NOT_FOUND") return {title: "Not found", text: message, code};
  if (code === "VALIDATION_FAILED") return {title: "The admin API did not accept this", text: message, code};
  if (code === "NETWORK") return {title: "Fleet could not reach the admin API", text: message, code};
  return {title: "Could not do this", text: message, code};
}
