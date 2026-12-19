import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
export default function Creer(){return (<View style={s.c}><Text style={s.h}>Creer</Text><Text style={s.p}>Speak-while-Sketch : parler en dessinant, texte flottant, objets de lumière.</Text><Text style={s.p}>Moteur : react-native-webgpu (Dawn) + Skia Graphite zéro-copie + Three.js WebGPU. Voir src/spatial/viewport.ts.</Text></View>);}
const s=StyleSheet.create({c:{flex:1,padding:20,gap:12},h:{color:'#fff',fontSize:24,fontWeight:'800'},p:{color:'#cfe3ff',fontSize:16,lineHeight:23}});
