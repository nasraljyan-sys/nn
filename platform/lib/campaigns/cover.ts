/**
 * The cover of a campaign: a picture of its own content that the agency chose to show in public,
 * with the name of who allowed it (migration 0032). It is the one stored file that is ever shown in
 * a page. Pure: no server import.
 */

/** The largest picture that can be a cover, in megabytes. The database holds the same number. */
export const COVER_MAX_MB = 4;

/** The pictures that can be one. */
export const coverTypes: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];

/** Where a cover is served. The file's id is the whole address: it is answered only while the file is a cover. */
export const coverPath = (fileId: string): string => `/api/covers/${fileId}`;
