/**
 * Programmatic design tokens for Recharts and inline canvas components
 * where CSS custom properties cannot be read directly by SVG attributes.
 */
export const chartTokens = {
  brandTeal: '#14B8A6',
  brandEmerald: '#10B981',
  brandGlow: '#2DD4BF',
  infoSky: '#38BDF8',
  aiIndigo: '#818CF8',
  warningAmber: '#F59E0B',
  dangerRed: '#EF4444',
  gridStroke: 'var(--mm-chart-grid)',
  axisStroke: 'var(--mm-chart-axis)',
} as const;
