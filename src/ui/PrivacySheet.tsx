// Gizlilik politikası uygulama içinde. Metin docs/privacy.html ile aynı olmalı (mağaza o adresi gösterir).
import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { UI } from '../game/palette';
import { getLang, t } from '../i18n';
import { Btn } from './kit';

const TEXT: Record<'tr' | 'en', ['h' | 'p', string][]> = {
  en: [
    ['p', "Last updated: December 3, 2026 (v2)"],
    ['p', "Floxi does not require an account and does not ask for your name, e-mail address or any other information that identifies you. We run no servers of our own for the game."],
    ['h', "Data stored on your device"],
    ['p', "Your progress, balances, purchases and settings are stored only on your device. We cannot see them. If you delete the app or reset your device, they may be lost unless your device backup restores them."],
    ['h', "Analytics and crash reports"],
    ['p', "We use Google Firebase (Analytics, Crashlytics, Remote Config) to understand how the game is played, fix crashes and adjust game settings. Firebase may collect an app instance identifier, device model, operating system version, app version, approximate region, gameplay events (for example level started or completed, purchase made) and crash logs. This data is not linked to your name or e-mail. See Firebase privacy information (https://firebase.google.com/support/privacy)."],
    ['h', "Backup code"],
    ['p', "The optional backup code in Settings is created on your device. It leaves your device only if you share it yourself."],
    ['h', "Ads"],
    ['p', "Floxi shows ads through Google AdMob. AdMob may collect and use device identifiers (such as the advertising ID), approximate location and ad interaction data to serve and measure ads. Where required (EEA, UK), you are asked for consent first; on iOS you are asked for tracking permission. You can change your choices in Settings → Privacy and ad preferences, or in your device settings. See Google's advertising policies (https://policies.google.com/technologies/ads). There are no mandatory ads; rewarded ads are optional."],
    ['h', "Purchases"],
    ['p', "In-app purchases are processed by Apple (App Store) or Google (Google Play). We do not receive or store your payment details. Use \"Restore purchases\" in Settings to recover non-consumable items on a new device with the same Apple ID or Google account."],
    ['h', "Children"],
    ['p', "Floxi is not directed at children under 13 and we do not knowingly collect their data."],
    ['h', "Changes and contact"],
    ['p', "We may update this policy; the date above will change. Questions: arkagu.software@gmail.com"],
  ],
  tr: [
    ['p', "Son güncelleme: 3 Aralık 2026"],
    ['p', "Floxi hesap gerektirmez; adınızı, e-posta adresinizi veya sizi tanıtan başka bir bilgiyi istemez. Oyun için kendi sunucumuzu çalıştırmıyoruz."],
    ['h', "Cihazınızda saklanan veriler"],
    ['p', "İlerlemeniz, bakiyeleriniz, satın aldıklarınız ve ayarlarınız yalnızca cihazınızda tutulur; biz göremeyiz. Uygulamayı silerseniz ya da cihazı sıfırlarsanız, cihaz yedeğiniz geri yüklemezse kaybolabilir."],
    ['h', "Ölçüm ve çökme raporları"],
    ['p', "Oyunun nasıl oynandığını anlamak, çökmeleri düzeltmek ve oyun ayarlarını yapmak için Google Firebase'i (Analytics, Crashlytics, Remote Config) kullanıyoruz. Firebase bir uygulama örneği kimliği, cihaz modeli, işletim sistemi ve uygulama sürümü, yaklaşık bölge, oyun olayları (ör. seviye başladı/bitti, satın alma yapıldı) ve çökme kayıtlarını toplayabilir. Bu veri adınıza ya da e-postanıza bağlanmaz. Ayrıntı: Firebase gizlilik bilgisi (https://firebase.google.com/support/privacy)."],
    ['h', "Yedek kodu"],
    ['p', "Ayarlar'daki isteğe bağlı yedek kodu cihazınızda oluşturulur. Siz paylaşmadıkça cihazınızdan çıkmaz."],
    ['h', "Reklamlar"],
    ['p', "Floxi reklamları Google AdMob ile gösterir. AdMob reklamları sunmak ve ölçmek için cihaz tanımlayıcılarını (reklam kimliği gibi), yaklaşık konumu ve reklam etkileşim verilerini toplayıp kullanabilir. Gerekli bölgelerde (AEA, Birleşik Krallık) önce onayınız istenir; iOS'ta izleme izni sorulur. Tercihlerinizi Ayarlar → Gizlilik ve reklam tercihleri bölümünden ya da cihaz ayarlarından değiştirebilirsiniz. Ayrıntı: Google reklam politikaları (https://policies.google.com/technologies/ads?hl=tr). Zorunlu reklam yoktur; ödüllü reklamlar isteğe bağlıdır."],
    ['h', "Satın almalar"],
    ['p', "Uygulama içi satın almaları Apple (App Store) veya Google (Google Play) işler. Ödeme bilgilerinizi almayız ve saklamayız. Yeni cihazda aynı Apple kimliği ya da Google hesabıyla Ayarlar'daki \"Satın alımları geri yükle\" düğmesi kalıcı ürünlerinizi geri getirir."],
    ['h', "Çocuklar"],
    ['p', "Floxi 13 yaşın altındaki çocuklara yönelik değildir ve bilerek onların verisini toplamayız."],
    ['h', "Değişiklikler ve iletişim"],
    ['p', "Bu politikayı güncelleyebiliriz; yukarıdaki tarih değişir. Sorularınız için: arkagu.software@gmail.com"],
  ],
};

export default function PrivacySheet({ visible, onClose }: { visible: boolean; onClose(): void }) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.root}>
        <ScrollView contentContainerStyle={styles.body}>
          <Text style={styles.title}>{t('settings.policy')}</Text>
          {TEXT[getLang()].map(([kind, text], i) => (
            <Text key={i} selectable style={kind === 'h' ? styles.h : styles.p}>
              {text}
            </Text>
          ))}
        </ScrollView>
        <View style={styles.foot}>
          <Btn label={t('common.back')} onPress={onClose} primary />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: UI.bg },
  body: { padding: 24, gap: 10, width: '100%', maxWidth: 640, alignSelf: 'center' },
  title: { color: UI.text, fontSize: 26, fontFamily: 'Baloo2_800ExtraBold' },
  h: { color: UI.text, fontSize: 16, fontFamily: 'Nunito_800ExtraBold', marginTop: 8 },
  p: { color: UI.text, fontSize: 14, lineHeight: 21, fontFamily: 'Nunito_700Bold' },
  foot: { paddingHorizontal: 24, paddingBottom: 32, paddingTop: 8 },
});
