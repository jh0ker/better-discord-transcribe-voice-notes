import React from 'react';

import { useTranscription } from '../lib/transcription';

type OriginalItem = {
  content_scan_version: Number;
  content_type: string;
  duration_secs: Number;
  filename: string;
  id: string;
  proxy_url: string;
  size: Number;
  spoiler: boolean;
  url: string;
  /** Only set for voice notes. */
  waveform?: string;
};

export type Item = {
  uniqueId: string;
  originalItem: OriginalItem;
  contentType: string;
  downloadUrl: string;
  spoiler: boolean;
  type: 'AUDIO' | 'VIDEO';
  width?: Number;
  height?: Number;
};

export type TranscribeButtonProps = {
  item: Item;
};

const TranscribeButton: React.FC<TranscribeButtonProps> = ({ item }) => {
  if (item.type !== 'AUDIO') {
    return <React.Fragment></React.Fragment>;
  }

  const { transcription, isLoading, error, transcribeItem } =
    useTranscription(item);

  return (
    <div
      style={
        {
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'start',
          gap: '8px',
        } as const
      }
    >
      <p
        style={
          {
            margin: 0,
            color: 'var(--text-default)',
            lineHeight: '1.375rem',
            wordWrap: 'break-word',
            whiteSpace: 'break-spaces',
          } as const
        }
      >
        {error !== undefined && (
          <React.Fragment>
            Error: <br />
            <pre
              style={{
                fontFamily: '"Mononoki Nerd Font", Consolas, monospace',
                whiteSpace: 'pre-wrap',
              }}
            >
              {error}
            </pre>
          </React.Fragment>
        )}
        {transcription?.trim() === '' ? (
          <i>No speech detected.</i>
        ) : (
          transcription
        )}
      </p>
      {transcription === undefined && (
        <BdApi.Components.Button
          onClick={transcribeItem}
          className="TVN__button__blurple"
          color={BdApi.Components.Button.Colors.CUSTOM}
          size={BdApi.Components.Button.Sizes.SMALL}
          disabled={isLoading}
        >
          {isLoading ? 'Transcribing...' : 'Transcribe'}
        </BdApi.Components.Button>
      )}
    </div>
  );
};

export type WithTranscribeButtonProps = {
  children: React.ReactNode;
  item: Item;
};

export const WithTranscribeButton: React.FC<WithTranscribeButtonProps> = ({
  children,
  item,
}) => {
  return (
    <div
      style={
        {
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'start',
          gap: '8px',
        } as const
      }
    >
      <div>{children}</div>
      <TranscribeButton key={item.uniqueId} item={item} />
    </div>
  );
};
