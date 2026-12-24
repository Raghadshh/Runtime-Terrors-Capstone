import { formatAccessibilitySummary, getTextSizeMeta } from '../../src/features/accessibility/accessibility';

describe('accessibility helpers', () => {
  it('returns standard text-size scaling metadata', () => {
    expect(getTextSizeMeta('standard').scale).toBe(1.0);
    expect(getTextSizeMeta('large').scale).toBe(1.15);
    expect(getTextSizeMeta('extra_large').scale).toBe(1.3);
  });

  it('formats summary for SettingsScreen row', () => {
    expect(
      formatAccessibilitySummary({
        textSize: 'large',
        highContrast: true,
        reduceMotion: false,
        quietMode: false,
      })
    ).toBe('Large text • High contrast');
  });
});