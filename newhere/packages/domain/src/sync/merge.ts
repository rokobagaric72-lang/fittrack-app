import type { UserTaskState } from '../journey/model';

export type TaskStateMap = Record<string, UserTaskState>;

export interface MergeResult {
  merged: TaskStateMap;
  /** Entries where the local copy is newer and must be pushed to the server. */
  toPush: UserTaskState[];
}

/**
 * Last-write-wins merge of local (device) and remote (server) task states.
 * Deterministic: on equal timestamps the remote copy wins.
 */
export function mergeTaskStates(local: TaskStateMap, remote: TaskStateMap): MergeResult {
  const merged: TaskStateMap = { ...remote };
  const toPush: UserTaskState[] = [];
  for (const [id, localState] of Object.entries(local)) {
    const remoteState = remote[id];
    if (!remoteState || Date.parse(localState.updatedAt) > Date.parse(remoteState.updatedAt)) {
      merged[id] = localState;
      toPush.push(localState);
    }
  }
  return { merged, toPush };
}
