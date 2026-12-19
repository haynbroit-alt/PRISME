import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
export default function Sculpter(){return (<View style={s.c}><Text style={s.h}>Sculpter</Text><Text style={s.p}>Taille, teinte, lumière, effets TSL en langage naturel, curseurs bornés.</Text><Text style={s.p}>Moteur : react-native-webgpu (Dawn) + Skia Graphite zéro-copie + Three.js WebGPU. Voir src/spatial/viewport.ts.</Text></View>);}
const s=StyleSheet.create({c:{flex:1,padding:20,gap:12},h:{color:'#fff',fontSize:24,fontWeight:'800'},p:{color:'#cfe3ff',fontSize:16,lineHeight:23}});
