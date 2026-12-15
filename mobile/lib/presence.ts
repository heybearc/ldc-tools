export type ChatPresence = {
  choice: string;
  choiceLabel?: string;
  state: string;
  label: string;
  message: string | null;
};

export function presenceColor(state: string | undefined) {
  if (state === 'AVAILABLE') return '#16a34a';
  if (state === 'WORKING') return '#0f766e';
  if (state === 'AWAY' || state === 'BE_RIGHT_BACK') return '#d97706';
  if (state === 'BUSY' || state === 'DO_NOT_DISTURB') return '#dc2626';
  return '#9ca3af';
}
