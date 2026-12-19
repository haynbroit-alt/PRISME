import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
export default function Perform(){return (<View style={s.c}><Text style={s.h}>Perform</Text><Text style={s.p}>Mode Perform tactile : jouer la scène en direct, audio spatial HRTF.</Text><Text style={s.p}>Moteur : react-native-webgpu (Dawn) + Skia Graphite zéro-copie + Three.js WebGPU. Voir src/spatial/viewport.ts.</Text></View>);}
const s=StyleSheet.create({c:{flex:1,padding:20,gap:12},h:{color:'#fff',fontSize:24,fontWeight:'800'},p:{color:'#cfe3ff',fontSize:16,lineHeight:23}});
