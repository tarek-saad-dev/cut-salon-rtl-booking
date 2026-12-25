/** A CUT CLUB sign-in lasts 180 days on a device and slides forward on each visit (Tarek 2026-12-25). */
export const CLUB_SESSION_MAX_AGE_SECONDS = 180 * 24 * 60 * 60;
/** The browser cookie is rewritten at most once a day; this short marker says it was. */
export const CLUB_SESSION_REFRESH_MARKER = "cutclub_session_seen";
