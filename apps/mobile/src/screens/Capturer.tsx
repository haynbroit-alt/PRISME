import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
// Module Capturer — une action principale, gros bouton dans le bas de l'écran (dossier PRISME UX).
export default function Capturer(){return (<View style={s.c}><Text style={s.h}>Capturer</Text><Text style={s.p}>Filmer lentement autour d'un lieu. Permission caméra seulement au toucher.</Text><View style={s.bas}><Pressable style={s.gros} accessibilityRole="button"><Text style={s.gt}>Tourner autour</Text></Pressable></View></View>);}
const s=StyleSheet.create({c:{flex:1,padding:20,gap:12},h:{color:'#fff',fontSize:26,fontWeight:'800'},p:{color:'#cfe3ff',fontSize:17,lineHeight:24},bas:{flex:1,justifyContent:'flex-end'},gros:{minHeight:64,backgroundColor:'#ffc766',borderRadius:999,alignItems:'center',justifyContent:'center'},gt:{color:'#241a02',fontSize:19,fontWeight:'800'}});
