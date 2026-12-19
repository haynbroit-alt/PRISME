import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Explorer from './src/screens/Explorer';
import Sculpter from './src/screens/Sculpter';
import Creer from './src/screens/Creer';
import Perform from './src/screens/Perform';
const MODES = ['Explorer','Sculpter','Créer','Perform'] as const;
export default function App(){
  const [mode,setMode]=useState<(typeof MODES)[number]>('Explorer');
  return (<View style={s.root}><StatusBar style="light"/>
    <Text style={s.title}>PRISME</Text>
    <View style={s.body}>{mode==='Explorer'?<Explorer/>:mode==='Sculpter'?<Sculpter/>:mode==='Créer'?<Creer/>:<Perform/>}</View>
    <View style={s.bar}>{MODES.map(m=>(<Pressable key={m} onPress={()=>setMode(m)} style={[s.btn,mode===m&&s.on]}><Text style={s.txt}>{m}</Text></Pressable>))}</View>
  </View>);
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:'#050914',paddingTop:48},title:{color:'#f5c86b',fontSize:28,fontWeight:'800',textAlign:'center',letterSpacing:4},body:{flex:1},bar:{flexDirection:'row',gap:8,padding:12},btn:{flex:1,backgroundColor:'#12203f',borderRadius:16,paddingVertical:16,alignItems:'center'},on:{backgroundColor:'#0e7c86'},txt:{color:'#fff',fontWeight:'700'}});
