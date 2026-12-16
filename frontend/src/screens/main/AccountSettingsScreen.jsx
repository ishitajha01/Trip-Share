import React, { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useDispatch } from 'react-redux';
import client from '../../api/client';
import { clearAuthUser, clearTokens, saveAuthUser } from '../../services/auth/authStorage';
import { logout, updateProfile } from '../../store/authSlice';

const preferences = [
  ['trip_invitations', 'Trip invitations'], ['trip_updates', 'Trip updates'],
  ['location_alerts', 'Location sharing alerts'], ['push_notifications', 'Push notifications'],
  ['email_notifications', 'Email notifications'], ['public_profile', 'Public profile'],
  ['location_sharing', 'Allow location sharing'],
];

export default function AccountSettingsScreen({ navigation }) {
  const dispatch = useDispatch();
  const [values, setValues] = useState(null);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  useEffect(() => {
    client.get('/api/profile/settings/').then(({ data }) => setValues(data))
      .catch((error) => Alert.alert('Could not load settings', error.message));
  }, []);
  const toggle = async (key, value) => {
    setBusy(true);
    try { setValues((await client.patch('/api/profile/settings/', { [key]: value })).data); }
    catch (error) { Alert.alert('Could not save setting', error.message); }
    finally { setBusy(false); }
  };
  const close = () => { setDialog(null); setEmail(''); setPassword(''); };
  const submit = async () => {
    if (!password || (dialog === 'email' && !email.trim())) return;
    setBusy(true);
    try {
      if (dialog === 'email') {
        const { data } = await client.post('/api/profile/change-email/', { email: email.trim(), password });
        dispatch(updateProfile(data));
        await saveAuthUser(data);
        Alert.alert('Email updated', 'Use your new email to sign in.');
      } else {
        await client.post('/api/profile/delete-account/', { password });
        await clearTokens();
        await clearAuthUser();
        dispatch(logout());
      }
      close();
    } catch (error) { Alert.alert('Could not complete request', error.message); }
    finally { setBusy(false); }
  };
  return <ScrollView contentContainerStyle={styles.page}>
    <Text style={styles.title}>Account settings</Text>
    <Pressable style={styles.row} onPress={() => navigation.navigate('ChangePassword')}><Text>Change password</Text></Pressable>
    <Pressable style={styles.row} onPress={() => setDialog('email')}><Text>Change email</Text></Pressable>
    <Pressable style={styles.row} onPress={() => setDialog('delete')}><Text style={styles.danger}>Delete account</Text></Pressable>
    <Text style={styles.heading}>Preferences</Text>
    {preferences.map(([key, label]) => <View key={key} style={styles.row}>
      <Text>{label}</Text><Switch value={values?.[key] ?? false} disabled={!values || busy} onValueChange={(value) => toggle(key, value)} />
    </View>)}
    <Modal visible={Boolean(dialog)} transparent animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}><View style={styles.card}>
        <Text style={styles.heading}>{dialog === 'email' ? 'Change email' : 'Delete account'}</Text>
        {dialog === 'delete' && <Text>Deleting your account also deletes trips you own. This cannot be undone.</Text>}
        {dialog === 'email' && <TextInput style={styles.input} placeholder="New email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />}
        <TextInput style={styles.input} placeholder="Current password" value={password} onChangeText={setPassword} secureTextEntry />
        <Pressable style={styles.action} disabled={busy} onPress={submit}><Text style={styles.actionText}>Confirm</Text></Pressable>
        <Pressable onPress={close}><Text>Cancel</Text></Pressable>
      </View></View>
    </Modal>
  </ScrollView>;
}
const styles = StyleSheet.create({
  page: { padding: 20, backgroundColor: 'white', flexGrow: 1 }, title: { fontSize: 26, fontWeight: '700', marginBottom: 12 },
  heading: { fontSize: 18, fontWeight: '700', marginVertical: 12 },
  row: { minHeight: 52, borderBottomWidth: 1, borderColor: '#e2e8f0', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  danger: { color: '#b91c1c' }, backdrop: { flex: 1, backgroundColor: '#0008', justifyContent: 'center', padding: 24 },
  card: { backgroundColor: 'white', padding: 20, borderRadius: 12, gap: 12 }, input: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 12 },
  action: { backgroundColor: '#2563eb', padding: 12, borderRadius: 8, alignItems: 'center' }, actionText: { color: 'white', fontWeight: '700' },
});
