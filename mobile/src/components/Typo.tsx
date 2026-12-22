import React from 'react';
import { StyleSheet, Text, TextProps } from 'react-native';

import { font } from '../theme';

export function H1({ style, ...p }: TextProps) {
  return <Text accessibilityRole="header" style={[styles.h1, style]} {...p} />;
}
export function H2({ style, ...p }: TextProps) {
  return <Text accessibilityRole="header" style={[font.h2, style]} {...p} />;
}
export function Body({ style, ...p }: TextProps) {
  return <Text style={[font.body, style]} {...p} />;
}
export function Muted({ style, ...p }: TextProps) {
  return <Text style={[font.small, style]} {...p} />;
}

const styles = StyleSheet.create({ h1: { ...font.h1 } });
