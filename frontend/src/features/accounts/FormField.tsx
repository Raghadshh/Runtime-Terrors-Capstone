import { AppText } from '@/components/app-text';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { colors, fonts } from './theme';

type Props = TextInputProps & {
  label: string;
  error?: string;
  hint?: string;
};

export function FormField({ label, error, hint, ...inputProps }: Props) {
  return (
    <View>
      <View style={[styles.card, error ? styles.errorCard : null]}>
        <AppText style={styles.label}>{label}</AppText>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.ink}
          style={styles.input}
          {...inputProps}
        />
      </View>
      {hint ? <AppText style={styles.hint}>{hint}</AppText> : null}
      {error ? <AppText style={styles.error}>{error}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    height: 82,
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 14,
    justifyContent: 'center',
  },
  errorCard: { borderColor: colors.error, borderWidth: 1 },
  label: { color: colors.muted, fontFamily: fonts.bold, fontSize: 13, marginBottom: 3 },
  input: { color: colors.ink, fontFamily: fonts.medium, fontSize: 17, padding: 0 },
  hint: { color: colors.muted, fontFamily: fonts.medium, fontSize: 12, marginTop: 4 },
  error: { color: colors.error, fontFamily: fonts.medium, fontSize: 12, marginTop: 4 },
});
