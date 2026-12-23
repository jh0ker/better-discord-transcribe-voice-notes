import type { Meta, Plugin } from 'betterdiscord/plugin';

import { Item, WithTranscribeButton } from './components/transcribe-button';
import { SettingsPanel } from './components/settings-panel';
import { bdApi } from './lib/shared';
import { CHANGELOG } from './changelog';

import styles from './styles.css?raw';

class TranscribeVoiceNotes implements Plugin {
  meta: Meta;
  abortControllerModuleSearch: AbortController | undefined;

  constructor(meta: Meta) {
    this.meta = meta;
  }

  async start(): Promise<void> {
    this.migrate();
    // --- Styles ---
    bdApi.DOM.addStyle(this.meta.name, styles);

    // --- Patches ---
    // The component reading these fields is not exported, so match the module source.
    const attachmentModuleFilter = bdApi.Webpack.Filters.bySource(
      '.duration_secs',
      '.waveform',
      '.url',
    );

    this.abortControllerModuleSearch?.abort();
    this.abortControllerModuleSearch = new AbortController();
    const timeoutSignal = AbortSignal.timeout(3000);
    const AttachmentModule = await bdApi.Webpack.waitForModule<
      Record<string, unknown> | undefined
    >(attachmentModuleFilter, {
      signal: AbortSignal.any([
        this.abortControllerModuleSearch.signal,
        timeoutSignal,
      ]),
    });

    if (this.abortControllerModuleSearch.signal.aborted) {
      console.warn('Plugin loading aborted');
      return;
    } else if (AttachmentModule === undefined) {
      console.error('Could not find AttachmentModule');
      this.showPluginLoadingError();
      return;
    }

    const componentKeys = Object.keys(AttachmentModule).filter(
      (key) => typeof AttachmentModule[key] === 'function',
    );

    if (componentKeys.length === 0) {
      console.error('Could not find any components in AttachmentModule');
      this.showPluginLoadingError();
      return;
    }

    // The exports for voice notes and other attachments can't be told apart by
    // their source, so patch all of them and check the item when rendering.
    for (const key of componentKeys) {
      bdApi.Patcher.instead(
        AttachmentModule as any,
        key,
        (thisObject, methodArguments, OriginalComponent) => {
          const originalNode = OriginalComponent(...methodArguments);

          const item = (methodArguments[0] as { item?: Item } | undefined)
            ?.item;

          if (!item?.originalItem?.waveform) {
            return originalNode;
          }

          return (
            <WithTranscribeButton item={item}>
              {originalNode}
            </WithTranscribeButton>
          );
        },
      );
    }
  }

  stop(): void {
    this.abortControllerModuleSearch?.abort();
    bdApi.Patcher.unpatchAll();
    bdApi.DOM.removeStyle(this.meta.name);
  }

  getSettingsPanel() {
    return SettingsPanel;
  }

  migrate() {
    const versionKey = 'version';
    const previousVersion = bdApi.Data.load(versionKey);
    const currentVersion = this.meta.version;
    console.debug('Previous version', previousVersion);
    console.debug('Current version', currentVersion);

    if (previousVersion === undefined) {
      console.log('First run');
      bdApi.Data.save(versionKey, currentVersion);
      return;
    } else if (previousVersion === currentVersion) {
      console.log('No migration needed');
      return;
    }

    console.log(
      'Migrating from version',
      previousVersion,
      'to',
      currentVersion,
    );

    if (bdApi.Utils.semverCompare(previousVersion, '0.1.3') > 0) {
      console.log('Applying migration to version 0.1.3');
      // Clear previously stored transcriptions
      bdApi.Data.delete('transcriptionCache');
    }

    console.log('Finished migrations');

    const changelog = CHANGELOG[currentVersion];
    if (previousVersion !== currentVersion && changelog) {
      console.log('Showing changelog for migration to version', currentVersion);
      BdApi.UI.showChangelogModal({
        title: 'Transcribe Voice Notes',
        subtitle: `version ${this.meta.version}`,
        ...changelog,
      });
    }

    bdApi.Data.save(versionKey, currentVersion);
  }

  /** Show errors during load manually, since BetterDiscord swallows them if `start` is async. */
  showPluginLoadingError() {
    bdApi.UI.showToast('TranscribeVoiceNotes failed to load', {
      type: 'error',
      icon: true,
    });
  }
}

module.exports = TranscribeVoiceNotes;
