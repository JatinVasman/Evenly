export type ActivityActionType =
  | "EXPENSE_ADDED"
  | "EXPENSE_EDITED"
  | "EXPENSE_DELETED"
  | "SETTLEMENT_RECORDED"
  | "GROUP_CREATED"
  | "GROUP_MEMBER_ADDED"
  | "GROUP_MEMBER_REMOVED"
  | "FRIEND_REQUEST_SENT"
  | "FRIEND_REQUEST_ACCEPTED";

export type ActivityEntityType =
  | "EXPENSE"
  | "SETTLEMENT"
  | "GROUP"
  | "FRIENDSHIP"
  | "USER";

export interface ActivityMetadata {
  title?: string;
  groupName?: string;
  groupId?: string;
  amountPaise?: number;
  toUserName?: string;
  fromUserName?: string;
  membersCount?: number;
  note?: string;
  [key: string]: unknown;
}

/**
 * ActivityLog has been eliminated to remove database write overhead and latency across all operations.
 * Returns null immediately (0ms, 0 database writes).
 */
export async function recordActivity(
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  ..._args: unknown[]
) {
  return null;
}
