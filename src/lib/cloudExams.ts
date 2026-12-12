import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import type { Exam, L } from '../services/dataService';

function asLang(value: unknown): L {
  if (value && typeof value === 'object') {
    const item = value as {bn?:string;en?:string};
    return {bn:item.bn || item.en || '', en:item.en || item.bn || ''};
  }
  const text = String(value || '');
  return {bn:text,en:text};
}
export function useCloudExams(): Exam[] {
  const [items,setItems]=useState<Exam[]>([]);
  useEffect(()=>{
    if(!db)return;
    return onSnapshot(query(collection(db,'exams'),where('active','==',true)),snap=>{
      setItems(snap.docs.map(document=>{
        const d=document.data();
        return {
          id:document.id,
          title:asLang(d.title),
          summary:asLang(d.summary),
          subjects:Array.isArray(d.subjects)?d.subjects:[],
          level:d.level==='upazila'?'upazila':'district',
          classMin:Number(d.classMin)||3,
          classMax:Number(d.classMax)||12,
          regDeadline:String(d.regDeadline||''),
          examDate:String(d.examDate||''),
          time:String(d.time||'10:00'),
          durationMin:Number(d.durationMin)||60,
          fee:Number(d.fee)||0,
          totalMarks:Number(d.totalMarks)||0,
          syllabus:Array.isArray(d.syllabus)?d.syllabus.map(asLang):[],
          rules:Array.isArray(d.rules)?d.rules.map(asLang):[],
          includes:Array.isArray(d.includes)?d.includes.map(asLang):[],
          published:d.published===true,
          publishAt:d.publishAt||null,
        } as Exam;
      }));
    });
  },[]);
  return items;
}
