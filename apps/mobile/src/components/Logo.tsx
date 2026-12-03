// Full Tara Bolo logo (1024×576 artwork), scaled to the available width.
import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { LOGO } from '@/lib/brand';

export function Logo({ maxWidth = 420 }: { maxWidth?: number }) {
  const [w, setW] = useState(320);
  return (
    <View onLayout={(e) => setW(Math.min(e.nativeEvent.layout.width, maxWidth))} style={{ width: '100%', alignItems: 'center' }}>
      <Image source={LOGO} accessibilityLabel="Tara Bolo — Sitaron Ki Suno, Apni Raah Chuno" resizeMode="contain"
        style={{ width: w, height: (w * 576) / 1024, borderRadius: 14 }} />
    </View>
  );
}
