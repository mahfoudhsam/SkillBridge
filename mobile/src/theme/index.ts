/** Design system SkillBridge (maquettes Semaine 4) : vert profond, menthe, ambre. */

export const colors = {
  primary: '#0D756C', // vert profond
  primaryDark: '#0A5A53',
  mint: '#CBFAF0', // menthe
  mintSoft: '#F0FDFA',
  amber: '#FEF0C7', // fond « à renforcer »
  amberText: '#93370D',
  indigo: '#E0E7FF', // pastille « Développe : … »
  indigoText: '#3730A3',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  border: '#E2E8F0',
  track: '#E5E7EB', // piste des jauges
  text: '#111827',
  textMuted: '#64748B',
  danger: '#B42318',
  dangerSoft: '#FEE4E2',
  grayPill: '#EEF2F6',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

export const font = {
  h1: { fontSize: 24, fontWeight: '700' as const, color: colors.text },
  h2: { fontSize: 16, fontWeight: '700' as const, color: colors.text },
  body: { fontSize: 14, color: colors.text },
  small: { fontSize: 12, color: colors.textMuted },
};

export const NIVEAU_MAX = 5;
