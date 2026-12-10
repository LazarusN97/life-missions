// Placeholder "night city" palette. Step 3 replaces this with the full look
// (custom fonts, Mission Passed screens, sounds).
export const colors = {
  bg: '#07070B',
  surface: '#14141C',
  border: '#2A2A38',
  text: '#F2F2F7',
  muted: '#8A8A9E',
  pink: '#FF2E88',
  cyan: '#22E6FF',
  green: '#3DFF7A',
  gold: '#FFC935',
  danger: '#FF4D4D',
} as const;

export const spacing = (n: number) => n * 4;
