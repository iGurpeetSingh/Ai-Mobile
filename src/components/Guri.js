import { requireOptionalNativeModule } from 'expo-modules-core';
import { useEffect, useState } from 'react';
import { Alert, PermissionsAndroid, Platform, Pressable, Text } from 'react-native';

export const agent = requireOptionalNativeModule('Guri');
export function Guri({busy}) {
  const [state,setState] = useState('');
  useEffect(() => {
    if (!agent) return;
    const timer = setInterval(() => setState(agent.status()), 800);
    return () => clearInterval(timer);
  },[]);
  if (!agent) return null;
  async function start() {
    try {
      const p = PermissionsAndroid.PERMISSIONS;
      const permissions = [p.RECORD_AUDIO,p.READ_CONTACTS,p.CALL_PHONE,p.READ_PHONE_STATE];
      if (Platform.Version >= 33) permissions.push(p.POST_NOTIFICATIONS);
      const grants = await PermissionsAndroid.requestMultiple(permissions);
      if (permissions.some(key => grants[key] !== 'granted')) {
        Alert.alert('Guri','माइक, कॉन्टैक्ट, फोन और नोटिफिकेशन की अनुमति दें।');
        return;
      }
      agent.enable(true);
    } catch (e) { Alert.alert('Guri',e.message); }
  }
  function toggle() {
    if (agent.status()) return agent.enable(false);
    Alert.alert('Guri • बैकग्राउंड कॉलिंग','Home पर भी माइक चालू रहेगा। आवाज़ फोन पर प्रोसेस होगी। कोई भी पास से आदेश और हाँ बोल सकता है। फोन लॉक होने पर सुनना रुकेगा। नोटिफिकेशन से बंद करें।',[
      {text:'रद्द',style:'cancel'}, {text:'चालू करें',onPress:start}
    ]);
  }
  return <Pressable accessibilityRole="button" disabled={busy} onPress={toggle}
    style={{padding:14,borderRadius:18,borderWidth:1,borderColor:state?'#49edd9':'#929eff',backgroundColor:'#101c39'}}>
    <Text style={{color:'#adf5ff',fontWeight:'700',textAlign:'center'}}>GURI  •  {state ? state+'  ·  बंद करें':'बैकग्राउंड कॉलिंग चालू करें'}</Text>
    <Text style={{color:'#c7d1eb',textAlign:'center',marginTop:5}}>“गुरी, सुमित भाई को कॉल करो”</Text>
  </Pressable>;
}
