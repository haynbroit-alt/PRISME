import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Capturer from './src/screens/Capturer';
import Explorer from './src/screens/Explorer';
import Sculpter from './src/screens/Sculpter';
import Animer from './src/screens/Animer';
import Video from './src/screens/Video';
import Temps from './src/screens/Temps';
import Ambiance from './src/screens/Ambiance';
import Partager from './src/screens/Partager';
// 8 modules du dossier PRISME, français simple, un seul actif à la fois.
const MODES = ['Capturer','Explorer','Sculpter','Animer','Vidéo','Temps','Ambiance','Partager'] as const;
type Mode = (typeof MODES)[number];
const ECRANS: Record<Mode, React.ComponentType> = { Capturer, Explorer, Sculpter, Animer, 'Vidéo': Video, Temps, Ambiance, Partager };
export default function App(){
  const [mode,setMode]=useState<Mode>('Capturer');
  const Ecran = ECRANS[mode];
  return (<View style={s.root}><StatusBar style="light"/>
    <Text style={s.title}>PRISME</Text>
    <View style={s.body}><Ecran/></View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.bar}>
      {MODES.map(m=>(<Pressable key={m} onPress={()=>setMode(m)} accessibilityRole="button" style={[s.btn,mode===m&&s.on]}><Text style={s.txt}>{m}</Text></Pressable>))}
    </ScrollView>
  </View>);
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:'#050914',paddingTop:48},title:{color:'#f5c86b',fontSize:28,fontWeight:'800',textAlign:'center',letterSpacing:4},body:{flex:1},bar:{flexDirection:'row',gap:12,padding:12},btn:{minHeight:64,minWidth:96,backgroundColor:'#12203f',borderRadius:999,paddingHorizontal:18,alignItems:'center',justifyContent:'center'},on:{backgroundColor:'#ffc766'},txt:{color:'#fff',fontWeight:'700',fontSize:16}});
