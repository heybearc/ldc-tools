export type PhoneStep = {
  tap?: string;
  tapId?: string;
  see?: string;
  seeId?: string;
};

export type PhoneFeature = {
  id: string;
  steps: PhoneStep[];
};

export const phoneFeatures: PhoneFeature[] = [
  {
    id: 'my-work',
    steps: [{ see: 'My Work' }, { seeId: 'screen-my-work' }],
  },
  {
    id: 'available',
    steps: [
      { tap: 'Work' },
      { see: 'Tasks for this construction group. Claim work that no one has taken. Personnel can add work here.' },
      { seeId: 'screen-work' },
    ],
  },
  {
    id: 'projects',
    steps: [{ tap: 'Menu' }, { tapId: 'link-projects' }, { seeId: 'screen-projects' }],
  },
  {
    id: 'directory',
    steps: [{ tap: 'Directory' }, { see: 'Construction group' }, { seeId: 'screen-directory' }],
  },
  {
    id: 'chat',
    steps: [{ tap: 'Chat' }, { see: 'Chats' }, { seeId: 'screen-chat' }, { tap: 'Menu' }, { see: 'New chat' }],
  },
  {
    id: 'more',
    steps: [{ tap: 'Account' }, { see: 'Projects, references, processes, trade teams, feedback, and help are in Menu on each screen.' }, { seeId: 'screen-more' }],
  },
  {
    id: 'references',
    steps: [{ tap: 'Menu' }, { tapId: 'link-references' }, { seeId: 'screen-references' }],
  },
  {
    id: 'processes',
    steps: [{ tap: 'Menu' }, { tapId: 'link-processes' }, { seeId: 'screen-processes' }],
  },
  {
    id: 'trade-teams',
    steps: [{ tap: 'Menu' }, { tapId: 'link-trade-teams' }, { seeId: 'screen-trade-teams' }],
  },
  {
    id: 'feedback',
    steps: [{ tap: 'Menu' }, { tapId: 'link-feedback' }, { see: 'Send feedback' }, { seeId: 'screen-feedback' }],
  },
  {
    id: 'help',
    steps: [
      { tap: 'Menu' },
      { tapId: 'link-help' },
      { see: 'Choose a topic.' },
      { seeId: 'screen-help' },
    ],
  },
];

function yamlString(value: string) {
  return JSON.stringify(value);
}

export function renderFeatureFlow(feature: PhoneFeature) {
  const lines = ['appId: com.ldctools.mobile', '---', '- runFlow: ../shared/sign-in.yaml'];
  for (const step of feature.steps) {
    if (step.tap) lines.push(`- tapOn: ${yamlString(step.tap)}`);
    if (step.tapId) lines.push('- tapOn:', `    id: ${yamlString(step.tapId)}`);
    if (step.see) lines.push(`- assertVisible: ${yamlString(step.see)}`);
    if (step.seeId) lines.push('- assertVisible:', `    id: ${yamlString(step.seeId)}`);
  }
  return `${lines.join('\n')}\n`;
}
