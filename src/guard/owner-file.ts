import type { ReviewFacts } from '../review-approval/reviews.js';

/** owner-file-review: the one owner-only file an owner's approving review lets through. */
export const ROUTE_FILE = 'scripts/archive-job.mjs';

/** What GitHub says about a pull request on the route, or why it cannot be had. */
export type FileAsked =
  | {
      author: string;
      pushes: Array<{ actor: string; at: string; after: string }>;
      head: string;
      reviews: ReviewFacts[];
      base: string;
      defaultBranch: string;
      upToDate: boolean;
    }
  | { unknown: string };
