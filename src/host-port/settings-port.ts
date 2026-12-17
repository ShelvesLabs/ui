/** A declared setting's value. */
export type ShSettingValue = boolean | number | string;

/** The declared values, keyed by field id. */
export type ShSettingsSnapshot = Readonly<Record<string, ShSettingValue>>;

/** What a write answers: accepted, or refused with the host's reason code. */
export interface ShSettingWriteResult {
  /** `ok` when the value was stored, `refused` when the field did not take it. */
  readonly status: "ok" | "refused";
  /** The host's reason code for a refusal; absent when accepted. */
  readonly reason?: string;
}

/** Where declared settings are read, observed and written; the host's `settings` fits as is. */
export interface ShSettingsPort {
  /** The current values. */
  get(): ShSettingsSnapshot;
  /** Writes one field; a value the field cannot take is refused, never thrown. */
  set(key: string, value: ShSettingValue): ShSettingWriteResult;
  /** Calls the listener after a value changed, whoever changed it; answers the unsubscribe call. */
  subscribe(listener: (snapshot: ShSettingsSnapshot) => void): () => void;
}
