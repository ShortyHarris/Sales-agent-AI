/**
 * A conversation starts when the visitor writes something. Opening the widget already creates a thread,
 * so add this to a threads select and filter on STARTED_ROLE to leave those out.
 */
export const STARTED = "started:messages!inner(id)"
export const STARTED_ROLE = "started.role"
