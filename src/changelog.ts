import type { ChangelogModalOptions } from 'betterdiscord/ui';

export const CHANGELOG: Record<
  string,
  Pick<ChangelogModalOptions, 'blurb' | 'changes'>
> = {
  '0.1.7': {
    blurb: 'Discord moved things around again',
    changes: [
      {
        type: 'fixed',
        title: 'Fixed',
        items: [
          'The plugin works again with the latest Discord version',
          'The plugin still loads if Discord takes long to start',
          'Errors show a readable message instead of "{}"',
          'Leaving a channel while transcribing no longer lets you start a second request',
          'Requests without an answer stop after 5 minutes, so you can try again',
        ],
      },
      {
        type: 'changed',
        title: 'Changed',
        items: [
          'Each provider preset keeps its own API key and model. Your current ones stay with the preset you have selected.',
          'The "None (Custom)" preset needs a base URL. To use OpenAI, select the OpenAI preset.',
          'Voice notes without speech show "No speech detected"',
        ],
      },
    ],
  },
  '0.1.6': {
    blurb: 'Discord moved things around again',
    changes: [
      {
        type: 'fixed',
        title: 'Fixed',
        items: [
          'The plugin works again with the latest Discord version',
          'The plugin still loads if Discord takes long to start',
          'Leaving the base URL empty now uses OpenAI, as the settings say',
          'Errors show a readable message instead of "{}"',
          'Leaving a channel while transcribing no longer lets you start a second request',
        ],
      },
      {
        type: 'changed',
        title: 'Changed',
        items: [
          'Each provider preset keeps its own API key and model. Your current ones stay with the preset you have selected.',
          'Voice notes without speech show "No speech detected"',
        ],
      },
    ],
  },
  '0.1.5': {
    blurb: 'New Discord, new problems',
    changes: [
      {
        type: 'fixed',
        title: 'Fixed',
        items: [
          'The plugin works again',
          'Button style while transcribing fixed',
        ],
      },
      {
        type: 'changed',
        title: 'Internal',
        items: ['Update build system'],
      },
    ],
  },
};
