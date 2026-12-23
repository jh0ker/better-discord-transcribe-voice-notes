import { bdApi } from './shared';

const SETTINGS_KEY = `settings`;

export const transcriptionCache: Map<string, string> = new Map();

export type Provider = 'custom' | 'openai' | 'groq';

const DEFAULT_PROVIDER: Provider = 'custom';

/** The settings that apply to the selected provider. */
export interface Settings {
  api: {
    type: 'openai';
    provider: Provider;
    baseUrl: string | undefined;
    token: string;
    model: string | undefined;
  };
}

export type SettingsCategory = keyof Settings;

/** The settings as stored on disk, with an API key and model for each provider. */
interface SavedSettings {
  api?: Partial<Omit<Settings['api'], 'token' | 'model'>>;
  providers?: Partial<
    Record<Provider, Partial<Pick<Settings['api'], 'token' | 'model'>>>
  >;
}

export const loadSettings = (): Settings => {
  const saved: SavedSettings = bdApi.Data.load(SETTINGS_KEY) ?? {};
  const provider = saved.api?.provider ?? DEFAULT_PROVIDER;

  return {
    api: {
      type: 'openai',
      provider,
      baseUrl: saved.api?.baseUrl,
      token: saved.providers?.[provider]?.token ?? '',
      model: saved.providers?.[provider]?.model,
    },
  };
};

export const saveSetting = <T extends SettingsCategory>(
  category: T,
  id: keyof Settings[T],
  value: any,
) => {
  if (
    (category === 'api' && id === 'baseUrl' && value === '') ||
    (category === 'api' && id === 'model' && value === '')
  ) {
    value = undefined;
  }

  const saved: SavedSettings = bdApi.Data.load(SETTINGS_KEY) ?? {};

  if (id === 'token' || id === 'model') {
    const provider = saved.api?.provider ?? DEFAULT_PROVIDER;
    saved.providers = {
      ...saved.providers,
      [provider]: { ...saved.providers?.[provider], [id]: value },
    };
  } else {
    saved.api = { ...saved.api, [id]: value };
  }

  bdApi.Data.save(SETTINGS_KEY, saved);
};

/** Move an API key and model saved without a provider to the selected provider. */
export const migrateSettings = () => {
  const saved: SavedSettings & { api?: Partial<Settings['api']> } =
    bdApi.Data.load(SETTINGS_KEY) ?? {};
  const { token, model, ...api } = saved.api ?? {};

  if (token === undefined && model === undefined) return;

  const provider = api.provider ?? DEFAULT_PROVIDER;
  bdApi.Data.save(SETTINGS_KEY, {
    ...saved,
    api,
    providers: {
      ...saved.providers,
      [provider]: {
        ...saved.providers?.[provider],
        ...(token !== undefined && { token }),
        ...(model !== undefined && { model }),
      },
    },
  });
};
