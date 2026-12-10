// Night-city look: sunset over a dark skyline, green cash, gold respect.
export const colors = {
  bg: '#0B0612',
  surface: '#170F22',
  border: '#2C2140',
  text: '#F4EEFC',
  muted: '#9A8FB0',
  pink: '#FF2E88',
  orange: '#FF8A3D',
  cyan: '#22E6FF',
  green: '#57E389',
  gold: '#FFC935',
  danger: '#FF4D4D',
  skyTop: '#2B0A3D',
  skyMid: '#7A1350',
} as const;

export const fonts = {
  display: 'Anton_400Regular', // big condensed headlines
  hud: 'Rajdhani_700Bold', // money, labels, numbers
  hudSemi: 'Rajdhani_600SemiBold',
} as const;

export const sunset = [colors.skyTop, colors.skyMid, colors.pink, colors.orange] as const;
export const buttonGradient = [colors.pink, colors.orange] as const;

export const spacing = (n: number) => n * 4;
