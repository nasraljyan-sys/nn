import type { ChipTone } from '@/components/ui/status-chip';

/** The words of support and the learning centre that the database and the interface share. Pure: no server import. */

export const ticketStatuses = ['open', 'pending', 'resolved', 'closed'] as const;
export type TicketStatus = (typeof ticketStatuses)[number];
export const ticketTone: Record<TicketStatus, ChipTone> = { open: 'wait', pending: 'info', resolved: 'ok', closed: 'mute' };

/** What a message may be about, by side (`cmd_ticket_open`, 0028). */
export const clipperCategories = ['clip', 'reward', 'withdrawal', 'account', 'campaign', 'other'] as const;
export const brandCategories = ['campaign', 'report', 'billing', 'account', 'other'] as const;
export const ticketCategories = [...new Set([...clipperCategories, ...brandCategories])];
export type TicketCategory = (typeof clipperCategories)[number] | (typeof brandCategories)[number];
export const categoryList = ticketCategories as [TicketCategory, ...TicketCategory[]];

export const ticketShows = ['open', 'pending', 'done'] as const;
export type TicketShow = (typeof ticketShows)[number];

export const audiences = ['clipper', 'brand'] as const;
export type Audience = (typeof audiences)[number];
