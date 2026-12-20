import { requireOptionalNativeModule } from 'expo-modules-core';
import { useEffect, useState } from 'react';
import { Alert, PermissionsAndroid, Platform, Pressable, Text, View } from 'react-native';

export const agent = requireOptionalNativeModule('Guri');
export function Guri({busy}) {
  const [info,setInfo] = useState({state:'',detail:'',heard:'',level:0});
  const [starting,setStarting] = useState(false);
  useEffect(() => {
    if (!agent) return;
    const read = () => setInfo(agent.diagnostics?.() ?? {state:agent.status()});
    read();
    const timer = setInterval(read, 300);
    return () => clearInterval(timer);
  },[]);
  if (!agent) return null;
  const {state,detail,heard,level} = info;
  async function start() {
    setStarting(true);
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
    finally { setStarting(false); }
  }
  function toggle() {
    try {
      if (agent.status()) return agent.enable(false);
      Alert.alert('Guri • बैकग्राउंड कॉलिंग','Home पर भी माइक चालू रहेगा। आवाज़ फोन पर प्रोसेस होगी। कोई भी पास से आदेश और हाँ बोल सकता है। फोन लॉक होने पर सुनना रुकेगा। नोटिफिकेशन से बंद करें।',[
        {text:'रद्द',style:'cancel'}, {text:'चालू करें',onPress:start}
      ]);
    } catch(e) { Alert.alert('Guri',e.message); }
  }
  return <View style={{padding:14,borderRadius:18,borderWidth:1,borderColor:state?'#49edd9':'#929eff',backgroundColor:'#101c39',gap:8}}>
    <Pressable accessibilityRole="button" disabled={busy||starting} onPress={toggle}>
      <Text style={{color:'#adf5ff',fontWeight:'700',textAlign:'center'}}>GURI  •  {starting?'अनुमति ले रहा है':state ? state+'  ·  बंद करें':'बैकग्राउंड कॉलिंग चालू करें'}</Text>
      <Text style={{color:'#c7d1eb',textAlign:'center',marginTop:5}}>“गुरी” बोलें, फिर “सुमित भाई को कॉल करो”</Text>
    </Pressable>
    {Boolean(state)&&<View accessibilityLabel="Microphone signal" style={{height:5,borderRadius:4,backgroundColor:'#263a5b',overflow:'hidden'}}>
      <View style={{height:5,width:Math.max(0,Math.min(100,Number(level)||0))+'%',backgroundColor:'#49edd9'}}/>
    </View>}
    {Boolean(heard)&&<Text style={{color:'#c7d1eb',textAlign:'center'}}>सुना गया: {heard}</Text>}
    {Boolean(detail)&&<Text accessibilityLiveRegion="polite" style={{color:'#ffd690',textAlign:'center'}}>{detail}</Text>}
    {Boolean(detail)&&<Pressable onPress={()=>agent.ttsSettings?.()}><Text style={{color:'#9cecff',textAlign:'center'}}>Voice settings खोलें</Text></Pressable>}
  </View>;
}
