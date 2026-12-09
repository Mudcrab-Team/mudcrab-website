export const FEEDBACK_KINDS = ['bug', 'compatibility', 'idea'] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];
export type FeedbackField = 'kind' | 'message' | 'contact' | 'modName' | 'modVersion';
export type FeedbackErrors = Partial<Record<FeedbackField, string>>;

export const MESSAGE_MIN = 10;
export const MESSAGE_MAX = 2000;
export const CONTACT_MAX = 120;
export const MOD_NAME_MAX = 120;
export const MOD_VERSION_MAX = 60;
