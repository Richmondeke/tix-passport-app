import { useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Image, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { File, Paths } from 'expo-file-system';
import { StatusBar } from 'expo-status-bar';
import * as Sharing from 'expo-sharing';
import * as Splash from 'expo-splash-screen';
import { HOME, ours, where } from './rules.mjs';

Splash.preventAutoHideAsync().catch(() => {});
const droid = Platform.OS === 'android', out = (u) => Linking.openURL(u).catch(() => {});
const READY = "document.addEventListener('DOMContentLoaded',function(){window.ReactNativeWebView.postMessage('{\"type\":\"ready\"}')});true;";
// The last passport opened, kept on the phone as a picture so it works at the door with no signal.
const kept = () => { const f = new File(Paths.document, 'passport.jpg'); return f.exists ? f : null; };
const bytes = (data) => { const m = /^data:[\w/+.-]+(?:;[\w=-]+)*;base64,(.+)$/.exec(data || ''); return m && m[1].length < 3e7 ? m[1] : null; };
const write = async (dir, name, data) => { const b = bytes(data); if (!b) return null; const f = new File(dir, name); f.create({ overwrite: true }); await f.write(b, { encoding: 'base64' }); return f; };

function Offline({ retry }) {
  const f = kept(); const [n] = useState(Date.now());
  return <ScrollView style={s.fill} contentContainerStyle={s.off}>
    <Text style={s.h1} accessibilityRole="header">No internet</Text>
    <Text style={s.p}>{f ? 'This is the last passport you opened. Show the code at the door with a valid ID.' : 'Check your connection, then try again.'}</Text>
    {f && <Image source={{ uri: `${f.uri}?${n}` }} style={s.pass} resizeMode="contain" accessibilityLabel="Your saved passport" />}
    <Pressable style={s.btn} onPress={retry} accessibilityRole="button"><Text style={s.btnt}>Try again</Text></Pressable>
  </ScrollView>;
}

export default function App() {
  const web = useRef(null), at = useRef(HOME), back = useRef(false), [bad, setBad] = useState(false), [n, setN] = useState(0), [start, setStart] = useState(null);
  const again = () => { setBad(false); setN((x) => x + 1); };
  useEffect(() => {
    Linking.getInitialURL().then((u) => setStart(ours(u) ? u : HOME)).catch(() => setStart(HOME));
    const l = Linking.addEventListener('url', ({ url }) => { if (ours(url)) { at.current = url; setStart(url); again(); } });
    const b = BackHandler.addEventListener('hardwareBackPress', () => { if (!back.current) return false; web.current?.goBack(); return true; });
    const t = setTimeout(() => Splash.hideAsync().catch(() => {}), 6000); return () => { l.remove(); b.remove(); clearTimeout(t); };
  }, []);
  useEffect(() => { if (!bad) return; Splash.hideAsync().catch(() => {}); const a = AppState.addEventListener('change', (v) => { if (v === 'active') again(); }); return () => a.remove(); }, [bad]);
  const go = (r) => { const w = where(r.url, at.current, r.isTopFrame !== false); if (w === 'out') out(r.url); return w === 'stay'; };
  // Only our own pages may talk to the app, never a payment or bank page.
  const heard = async (e) => {
    if (!ours(e.nativeEvent.url)) return; let m; try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
    try {
      if (m.type === 'ready') await Splash.hideAsync();
      else if (m.type === 'keep') await write(Paths.document, 'passport.jpg', m.data);
      else if (m.type === 'file') { const name = String(m.name || 'tix-passport.png').replace(/[^\w.-]+/g, '-').replace(/^\.+/, '').slice(-80) || 'file', f = await write(Paths.cache, name, m.data); if (f && await Sharing.isAvailableAsync()) await Sharing.shareAsync(f.uri, { mimeType: /^data:([\w/+.-]+)/.exec(m.data)?.[1], dialogTitle: name }); }
    } catch (x) { console.warn(m.type, x.message); }
  };
  return <SafeAreaProvider><StatusBar style="light" /><SafeAreaView style={s.fill}><KeyboardAvoidingView style={s.fill} behavior={droid ? 'padding' : undefined} enabled={droid}>
    {bad ? <Offline retry={again} /> : start && <WebView key={n} ref={web} source={{ uri: n && ours(at.current) ? at.current : start }} style={s.web} containerStyle={s.web}
      applicationNameForUserAgent="TixPassportApp/1.0" originWhitelist={['*']} onShouldStartLoadWithRequest={go} onOpenWindow={({ nativeEvent: v }) => { if (where(v.targetUrl, HOME) === 'stay') web.current?.injectJavaScript(`location.href=${JSON.stringify(v.targetUrl)};true;`); else if (where(v.targetUrl, HOME) === 'out') out(v.targetUrl); }}
      onNavigationStateChange={(v) => { if (v.url && !v.url.startsWith('about:')) at.current = v.url; back.current = v.canGoBack; }} onMessage={heard} injectedJavaScriptBeforeContentLoaded={READY}
      onLoadEnd={() => Splash.hideAsync().catch(() => {})} onError={() => setBad(true)} renderError={() => <View style={s.web} />} onContentProcessDidTerminate={again} onRenderProcessGone={again}
      allowsBackForwardNavigationGestures allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false} mediaCapturePermissionGrantType="grantIfSameHostElseDeny" setSupportMultipleWindows allowFileAccess={false} mixedContentMode="never" sharedCookiesEnabled pullToRefreshEnabled overScrollMode="never" />}
  </KeyboardAvoidingView></SafeAreaView></SafeAreaProvider>;
}
const s = StyleSheet.create({ fill: { flex: 1, backgroundColor: '#0a0a0b' }, web: { flex: 1, backgroundColor: '#0a0a0b' }, off: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 }, h1: { color: '#fff', fontSize: 28, fontWeight: '800' }, p: { color: '#c9c9d1', fontSize: 17, lineHeight: 25, textAlign: 'center', maxWidth: 340 }, pass: { width: '100%', maxWidth: 420, aspectRatio: 0.75 }, btn: { backgroundColor: '#6a4bff', paddingVertical: 15, paddingHorizontal: 28, borderRadius: 16 }, btnt: { color: '#fff', fontSize: 17, fontWeight: '700' } });
