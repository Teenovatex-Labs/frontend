// Typed wrappers over the REST API. Shapes mirror the backend controllers; when a
// response changes there, change it here and the compiler shows every screen it touches.
//
// One file per domain lives in src/lib/services/. This file only re-exports them, so existing
// imports from "@/lib/services" keep working. To add a service, see CONTRIBUTING.md.

export * from "./services/labs";
export * from "./services/votes";
export * from "./services/points";
export * from "./services/inbox";
export * from "./services/people";
export * from "./services/account";
export * from "./services/events";
export * from "./services/learn";
export * from "./services/community";
export * from "./services/safety";
export * from "./services/admin";
export * from "./services/messages";
export * from "./services/labsDeep";
export * from "./services/pet";
export * from "./services/announcements";
export * from "./services/rewards";
export * from "./services/search";
export * from "./services/adminContent";
export * from "./services/imageReview";
export * from "./services/admissions";
export * from "./services/cohorts";
export * from "./services/history";
export * from "./services/onboarding";
export * from "./services/membership";
export * from "./services/badges";
export * from "./services/pointRules";
export * from "./services/challenges";
export * from "./services/pairing";
export * from "./services/hostedEvents";
