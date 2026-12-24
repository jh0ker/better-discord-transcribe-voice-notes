import { useCallback, useEffect, useState } from 'react';

import { loadSettings, transcriptionCache, type Settings } from './data';
import type { Item } from '../components/transcribe-button';

export const OPENAI_DEFAULT_BASE_URL = 'https://api.openai.com/v1';
export const OPENAI_DEFAULT_MODEL = 'whisper-1';

export const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';
export const GROQ_DEFAULT_MODEL = 'whisper-large-v3';

export const CUSTOM_DEFAULT_MODEL = OPENAI_DEFAULT_MODEL;

/** Get the base URL for the configured provider, empty if a custom one is missing */
export const getBaseUrl = (settings: Settings['api']) => {
  switch (settings.provider) {
    case 'openai':
      return OPENAI_DEFAULT_BASE_URL;
    case 'groq':
      return GROQ_BASE_URL;
    case 'custom':
      return settings.baseUrl ?? '';
  }
};

/** Get the default model for the configured provider */
export const getDefaultModel = (settings: Settings['api']) => {
  switch (settings.provider) {
    case 'openai':
      return OPENAI_DEFAULT_MODEL;
    case 'groq':
      return GROQ_DEFAULT_MODEL;
    case 'custom':
      return CUSTOM_DEFAULT_MODEL;
  }
};

const REQUEST_TIMEOUT_MS = 5 * 60 * 1000;

let abortController = new AbortController();

/** Cancel all requests in progress. */
export const cancelTranscriptions = () => {
  abortController.abort(new Error('The transcription was cancelled'));
  abortController = new AbortController();
};

/** Requests in progress by item ID, so that remounting doesn't start another one. */
const pendingTranscriptions: Map<string, Promise<string>> = new Map();

const fetchTranscription = async (
  item: Item,
  settings: Settings['api'],
): Promise<string> => {
  const signal = AbortSignal.any([
    abortController.signal,
    AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  ]);

  // Download the file
  const voiceNoteResponse = await fetch(item.originalItem.proxy_url, {
    signal,
  });
  if (!voiceNoteResponse.ok) {
    throw new Error(
      `Could not download the voice note (HTTP ${voiceNoteResponse.status})`,
    );
  }
  const voiceNoteBlob = await voiceNoteResponse.blob();

  // Run the transcription with the currently configured settings
  const formData = new FormData();
  formData.append('file', voiceNoteBlob, item.originalItem.filename);
  formData.append('model', settings.model ?? getDefaultModel(settings));

  const baseURL = getBaseUrl(settings).replace(/\/+$/, '');
  const openaiResponse = await fetch(`${baseURL}/audio/transcriptions`, {
    method: 'POST',
    body: formData,
    headers: {
      Authorization: `Bearer ${settings.token}`,
    },
    signal,
  });
  if (!openaiResponse.ok) {
    throw await openaiResponse
      .json()
      .catch(
        () => new Error(`The API responded with HTTP ${openaiResponse.status}`),
      );
  }

  const result = await openaiResponse.json();
  if (typeof result?.text !== 'string') {
    throw new Error('The API response does not contain a transcription');
  }
  return result.text;
};

/** Get the transcription from the cache, a request in progress or a new request. */
const getTranscription = async (item: Item, settings: Settings['api']) => {
  const cached = transcriptionCache.get(item.uniqueId);
  if (cached !== undefined) return cached;

  let request = pendingTranscriptions.get(item.uniqueId);
  if (request === undefined) {
    request = fetchTranscription(item, settings)
      .then((text) => {
        transcriptionCache.set(item.uniqueId, text);
        return text;
      })
      .finally(() => pendingTranscriptions.delete(item.uniqueId));
    pendingTranscriptions.set(item.uniqueId, request);
  }
  return request;
};

const formatError = (error: unknown) =>
  error instanceof Error ? error.message : JSON.stringify(error, null, 2);

export const useTranscription = (item: Item) => {
  const [transcription, setTranscription] = useState(() =>
    transcriptionCache.get(item.uniqueId),
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const showResult = useCallback(async (request: Promise<string>) => {
    setIsLoading(true);
    setError(undefined);
    try {
      setTranscription(await request);
    } catch (e) {
      setError(formatError(e));
      console.error(e);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const request = pendingTranscriptions.get(item.uniqueId);
    if (request !== undefined) showResult(request);
  }, [item.uniqueId, showResult]);

  const transcribeItem = useCallback(async () => {
    console.log('Transcribing item', item);
    const settings = loadSettings();

    // Only custom endpoints may work without an API key
    if (
      !URL.canParse(getBaseUrl(settings.api)) ||
      (settings.api.provider !== 'custom' && settings.api.token === '')
    ) {
      BdApi.UI.alert(
        'Invalid configuration',
        'Please configure your API access in the plugin settings.',
      );
      return;
    }

    await showResult(getTranscription(item, settings.api));
  }, [item, showResult]);

  return {
    transcription,
    isLoading,
    error,
    transcribeItem,
  };
};
