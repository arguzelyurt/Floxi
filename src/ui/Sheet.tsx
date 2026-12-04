import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { UI } from '../game/palette';
import { RewardFlyHost } from './RewardFly';

/** Alttan açılan basit pencere. */
export default function Sheet({ visible, onClose, children }: { visible: boolean; onClose(): void; children: React.ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>{children}</View>
      <RewardFlyHost />
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(42,37,80,0.45)' },
  sheet: { width: '100%', maxWidth: 640, alignSelf: 'center', backgroundColor: UI.panel, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40, alignItems: 'center', gap: 4 },
});
