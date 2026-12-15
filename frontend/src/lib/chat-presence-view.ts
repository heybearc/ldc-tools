export const PRESENCE_CHOICES = ['AUTO', 'AVAILABLE', 'AWAY', 'BUSY', 'DO_NOT_DISTURB', 'BE_RIGHT_BACK', 'OFFLINE'] as const;
export type PresenceChoice = (typeof PRESENCE_CHOICES)[number];
export type PresenceState = 'AVAILABLE' | 'WORKING' | 'AWAY' | 'BUSY' | 'DO_NOT_DISTURB' | 'BE_RIGHT_BACK' | 'OFFLINE';

export const PRESENCE_LABEL: Record<PresenceState, string> = {
  AVAILABLE: 'Available',
  WORKING: 'Working',
  AWAY: 'Away',
  BUSY: 'Busy',
  DO_NOT_DISTURB: 'Do not disturb',
  BE_RIGHT_BACK: 'Be right back',
  OFFLINE: 'Offline',
};

const CHOICE_LABEL: Record<PresenceChoice, string> = {
  AUTO: 'Automatic',
  AVAILABLE: 'Available',
  AWAY: 'Away',
  BUSY: 'Busy',
  DO_NOT_DISTURB: 'Do not disturb',
  BE_RIGHT_BACK: 'Be right back',
  OFFLINE: 'Appear offline',
};

/** Foreground heartbeats arrive about every 20 seconds. */
const ACTIVE_MS = 2 * 60 * 1000;
/** Still signed in, but the app or site has been in the background. */
const SIGNED_IN_MS = 10 * 60 * 1000;

export type PresenceView = {
  choice: PresenceChoice;
  choiceLabel: string;
  state: PresenceState;
  label: string;
  message: string | null;
};

export function parsePresenceChoice(value: unknown): PresenceChoice | null {
  return typeof value === 'string' && (PRESENCE_CHOICES as readonly string[]).includes(value)
    ? value as PresenceChoice
    : null;
}

export function effectivePresence(input: {
  choice?: PresenceChoice | null;
  message?: string | null;
  lastActiveAt?: Date | null;
  working?: boolean;
  now?: Date;
}): PresenceView {
  const choice = input.choice || 'AUTO';
  const now = input.now || new Date();
  const age = input.lastActiveAt ? now.getTime() - input.lastActiveAt.getTime() : Number.POSITIVE_INFINITY;
  const signedIn = age <= SIGNED_IN_MS;
  const active = age <= ACTIVE_MS;
  const note = input.message?.trim() || null;
  let state: PresenceState = 'OFFLINE';
  if (choice !== 'OFFLINE' && signedIn) {
    if (choice === 'DO_NOT_DISTURB') state = 'DO_NOT_DISTURB';
    else if (choice === 'BUSY') state = 'BUSY';
    else if (choice === 'BE_RIGHT_BACK') state = 'BE_RIGHT_BACK';
    else if (choice === 'AWAY') state = 'AWAY';
    else if (!active) state = 'AWAY';
    else if (input.working) state = 'WORKING';
    else state = 'AVAILABLE';
  }
  return {
    choice,
    choiceLabel: CHOICE_LABEL[choice],
    state,
    label: PRESENCE_LABEL[state],
    message: state === 'OFFLINE' ? null : note,
  };
}
