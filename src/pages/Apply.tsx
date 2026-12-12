import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, onSnapshot, query, where, limit, doc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { auth, db, functions } from '../firebase';
import { Field, PageHead } from '../components/ui';

type Exam = { id: string; title: { bn?: string; en?: string } | string; classMin: number; classMax: number; fee: number; examDate: string; regDeadline: string; active: boolean };
const callable = <T,>(name: string) => httpsCallable<Record<string, unknown>, T>(functions!, name);
const cleanMobile = (v: string) => v.replace(/[০-৯]/g, d => String('০১২৩৪৫৬৭৮৯'.indexOf(d))).replace(/\D/g, '').replace(/^88/, '');

export default function Apply() {
  const [user, setUser] = useState<any>(null);
  const [exams, setExams] = useState<Exam[]>([]);
  const [settings, setSettings] = useState({ bkash: '', nagad: '' });
  const [step, setStep] = useState(1);
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<{roll:string;fee:number;status:string}|null>(null);
  const [form, setForm] = useState({ examId:'', name:'', currentClass:'', school:'', upazila:'', mobile:'', password:'', confirm:'', provider:'bkash', payerName:'', senderMobile:'', transactionId:'' });
  const [myPayments, setMyPayments] = useState<any[]>([]);
  const [activeExam, setActiveExam] = useState<any>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [examResult, setExamResult] = useState<any>(null);
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    if (!db) return;
    const stop = onSnapshot(query(collection(db, 'exams'), where('active','==',true)), snap => setExams(snap.docs.map(d => ({id:d.id,...d.data()} as Exam))), e => setError(e.message));
    const stopSettings = onSnapshot(doc(db, 'settings', 'payments'), snap => { if(snap.exists()) setSettings({bkash:snap.data().bkash||'',nagad:snap.data().nagad||''}); });
    const stopAuth = auth ? onAuthStateChanged(auth, setUser) : () => {};
    return () => { stop(); stopSettings(); stopAuth(); };
  }, []);
  useEffect(() => {
    if (!db || !user) { setMyPayments([]); return; }
    return onSnapshot(query(collection(db,'paymentRequests'), where('uid','==',user.uid), limit(20)), snap => setMyPayments(snap.docs.map(d=>({id:d.id,...d.data()}))));
  }, [user]);
  useEffect(() => {
    if (!activeExam?.expiresAt) return;
    const updateTimer = () => setRemaining(Math.max(0, Math.floor((Date.parse(activeExam.expiresAt)-Date.now())/1000)));
    updateTimer();
    const timer = window.setInterval(updateTimer,1000);
    return () => window.clearInterval(timer);
  },[activeExam]);
  const startExam = async (examId:string) => {
    setBusy(true);setError('');setExamResult(null);
    try { const result=await callable<any>('getMyExam')({examId});setActiveExam(result.data);setAnswers(result.data.questions.map(()=>-1)); }
    catch(e:any){setError(e.message||'পরীক্ষা শুরু করা যায়নি।');}
    finally{setBusy(false);}
  };
  const submitExam = async () => {
    if(!activeExam)return;
    setBusy(true);setError('');
    try { const result=await callable<any>('submitExam')({examId:activeExam.exam.id,answers});setExamResult(result.data);setActiveExam(null); }
    catch(e:any){setError(e.message||'উত্তর জমা দেওয়া যায়নি।');}
    finally{setBusy(false);}
  };
  const eligible = useMemo(()=>exams.filter(e=>Number(form.currentClass)>=e.classMin && Number(form.currentClass)<=e.classMax),[exams,form.currentClass]);
  const update = (key:string,value:string) => setForm(s=>({...s,[key]:value}));
  const loginId = (mobile:string) => `${cleanMobile(mobile)}@students.fyc.invalid`;
  const submit = async (e:FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      if (step===1) {
        const cls=Number(form.currentClass), mobile=cleanMobile(form.mobile);
        if(!form.name.trim()||!form.school.trim()||!Number.isInteger(cls)||cls<3||cls>12||!/^01[3-9]\d{8}$/.test(mobile)||!form.examId) throw new Error('সব তথ্য সঠিকভাবে পূরণ করুন।');
        setStep(2); return;
      }
      if(step===2) {
        if(form.password.length<8||(mode==='register'&&form.password!==form.confirm)) throw new Error('পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে এবং দুটি পাসওয়ার্ড মিলতে হবে।');
        if(!auth) throw new Error('Firebase Authentication সেটআপ করা হয়নি।');
        if(mode==='login') { await signInWithEmailAndPassword(auth,loginId(form.mobile),form.password); setStep(4); return; }
        if(!auth.currentUser) await createUserWithEmailAndPassword(auth,loginId(form.mobile),form.password);
        setStep(3); return;
      }
      if(!auth?.currentUser) throw new Error('আগে লগইন সম্পন্ন করুন।');
      if(!form.payerName.trim()||!/^01[3-9]\d{8}$/.test(cleanMobile(form.senderMobile))||!form.transactionId.trim()) throw new Error('পেমেন্টকারীর নাম, নম্বর ও Transaction ID দিন।');
      const result=await callable<{roll:string;fee:number;status:string}>('submitApplication')({
        examId:form.examId,name:form.name.trim(),currentClass:Number(form.currentClass),school:form.school.trim(),
        upazila:form.upazila,mobile:cleanMobile(form.mobile),provider:form.provider,payerName:form.payerName.trim(),
        senderMobile:cleanMobile(form.senderMobile),transactionId:form.transactionId.trim()
      });
      setSuccess(result.data); setStep(4);
    } catch(err:any) { setError(err?.message || 'আবেদন জমা দেওয়া যায়নি।'); }
    finally { setBusy(false); }
  };
  const logout = async()=>{if(auth) await signOut(auth); setStep(1);setSuccess(null);};
  if(!auth||!db||!functions) return <div className="wrap section"><div className="notice-warn">Firebase configuration is incomplete. Please contact FYC.</div></div>;
  if(user && step===1 && mode==='register') {
    // Existing signed-in students can still see their payment status and log out.
  }
  return <>
    <PageHead title="শিক্ষার্থী নিবন্ধন ও লগইন" sub="তিন ধাপে আবেদন, অ্যাকাউন্ট এবং পেমেন্ট যাচাই।" />
    <div className="wrap section narrow">
      {success ? <div className="card pad apply-success"><div className="success-orbit">✓</div><span className="pill pill-open">আবেদন জমা হয়েছে</span><h2>আপনার আবেদন গ্রহণ করা হয়েছে!</h2><p>রোল নম্বর: <strong>{success.roll}</strong></p><p>ফি: ৳{success.fee} · পেমেন্ট: Admin approval pending</p><p>অ্যাডমিন আপনার Transaction ID যাচাই করার পর পরীক্ষাটি চালু হবে।</p><button className="btn" onClick={()=>{setSuccess(null);setStep(1);setForm(s=>({...s,transactionId:'',payerName:'',senderMobile:''}));}}>আরেকটি আবেদন</button></div>
      : step===4 ? <div className="card pad stack"><div className="success-orbit">✓</div><h2>আপনি লগইন করেছেন</h2><p>আপনার আবেদন ও পেমেন্টের অবস্থা নিচে দেখুন।</p><button className="btn" onClick={()=>{setMode('register');setStep(1);setForm(s=>({...s,examId:'',name:'',currentClass:'',school:'',upazila:'',payerName:'',senderMobile:'',transactionId:''}));}}>নতুন পরীক্ষায় আবেদন</button></div> : <div className="card pad stack">
        <div className="steps"><span className={step>=1?'active':''}>১ · ব্যক্তিগত তথ্য</span><span className={step>=2?'active':''}>২ · অ্যাকাউন্ট</span><span className={step>=3?'active':''}>৩ · পেমেন্ট</span></div>
        <div className="row between"><h2>{mode==='register'?'নতুন আবেদন':'শিক্ষার্থী লগইন'}</h2><button className="btn ghost sm" type="button" onClick={()=>{setMode(mode==='register'?'login':'register');setStep(2);setError('');}}>{mode==='register'?'আগে অ্যাকাউন্ট আছে? লগইন':'নতুন অ্যাকাউন্ট তৈরি'}</button></div>
        <form className="form" onSubmit={submit}>
          {step===1 && <>
            <Field wide label="পরীক্ষা নির্বাচন"><select required value={form.examId} onChange={e=>update('examId',e.target.value)}><option value="">পরীক্ষা নির্বাচন করুন</option>{(form.currentClass?eligible:exams).map(x=><option key={x.id} value={x.id}>{typeof x.title==='string'?x.title:x.title.bn} · ৳{x.fee}</option>)}</select></Field>
            <Field label="শিক্ষার্থীর নাম"><input required value={form.name} onChange={e=>update('name',e.target.value)} /></Field>
            <Field label="বর্তমান শ্রেণি"><select required value={form.currentClass} onChange={e=>update('currentClass',e.target.value)}><option value="">শ্রেণি</option>{[3,4,5,6,7,8,9,10,11,12].map(c=><option key={c} value={c}>{c}</option>)}</select></Field>
            <Field wide label="বিদ্যালয়ের নাম"><input required value={form.school} onChange={e=>update('school',e.target.value)} /></Field>
            <Field label="উপজেলা"><input required value={form.upazila} onChange={e=>update('upazila',e.target.value)} /></Field>
            <Field label="মোবাইল নম্বর (এটাই Login ID)"><input required inputMode="numeric" value={form.mobile} onChange={e=>update('mobile',e.target.value)} placeholder="01XXXXXXXXX" /></Field>
          </>}
          {step===2 && <>
            <Field wide label="Login ID (মোবাইল নম্বর)"><input required inputMode="numeric" value={form.mobile} onChange={e=>update('mobile',e.target.value)} /></Field>
            <Field label="Password"><input required type="password" minLength={8} value={form.password} onChange={e=>update('password',e.target.value)} /></Field>
            {mode==='register'&&<Field label="Confirm Password"><input required type="password" value={form.confirm} onChange={e=>update('confirm',e.target.value)} /></Field>}
            <p className="muted wide">Login ID হিসেবে মোবাইল নম্বর ব্যবহার হবে। পাসওয়ার্ড কারও সঙ্গে শেয়ার করবেন না।</p>
          </>}
          {step===3 && <>
            <div className="wide notice-warn">পরিশোধযোগ্য: <strong>৳{exams.find(x=>x.id===form.examId)?.fee ?? 0}</strong>. নিচের নম্বরে Send Money করুন। Payment approval না হওয়া পর্যন্ত পরীক্ষা খোলা হবে না।</div>
            <Field label="পেমেন্ট মাধ্যম"><select value={form.provider} onChange={e=>update('provider',e.target.value)}><option value="bkash">বিকাশ (bKash)</option><option value="nagad">নগদ (Nagad)</option></select></Field>
            <Field label="যে নম্বরে টাকা পাঠাবেন"><input readOnly value={settings[form.provider as 'bkash'|'nagad'] || 'Admin এখনো নম্বর যোগ করেননি'} /></Field>
            <Field label="পেমেন্টকারীর নাম"><input required value={form.payerName} onChange={e=>update('payerName',e.target.value)} /></Field>
            <Field label="যে নম্বর থেকে পেমেন্ট করেছেন"><input required inputMode="numeric" value={form.senderMobile} onChange={e=>update('senderMobile',e.target.value)} placeholder="01XXXXXXXXX" /></Field>
            <Field wide label="Transaction ID"><input required value={form.transactionId} onChange={e=>update('transactionId',e.target.value)} /></Field>
          </>}
          {error&&<p className="error wide">{error}</p>}
          <div className="wide row gap"><button className="btn" disabled={busy||(step===3&&!settings[form.provider as 'bkash'|'nagad'])}>{busy?'অপেক্ষা করুন…':step===3?'আবেদন জমা দিন':step===2&&mode==='login'?'লগইন করুন':'পরবর্তী ধাপ'}</button>{step>1&&<button className="btn ghost" type="button" onClick={()=>setStep(step-1)}>পেছনে</button>}</div>
        </form>
      </div>}
      {user&&<div className="card pad stack"><div className="row between"><h3>আমার পেমেন্টের অবস্থা</h3><div className="row gap"><button className="btn ghost sm" onClick={()=>{setSuccess(null);setMode('register');setStep(1);setForm(s=>({...s,examId:'',name:'',currentClass:'',school:'',upazila:'',payerName:'',senderMobile:'',transactionId:''}));}}>নতুন পরীক্ষায় আবেদন</button><button className="btn ghost sm" onClick={logout}>লগআউট</button></div></div>{myPayments.map(p=><div key={p.id} className="row between"><span>{p.roll} · ৳{p.fee}</span><span className={p.status==='approved'?'pill-open':'pill-upcoming'}>{p.status==='approved'?'অনুমোদিত':p.status==='rejected'?'প্রত্যাখ্যাত':'যাচাই চলছে'}</span>{p.status==='approved'&&<button className="btn sm" disabled={busy} onClick={()=>startExam(p.examId)}>পরীক্ষা শুরু করুন</button>}</div>)}{!myPayments.length&&<p className="muted">এখনো কোনো আবেদন নেই।</p>}</div>}
      {examResult&&<div className="notice-ok"><strong>পরীক্ষা জমা হয়েছে!</strong> সঠিক উত্তর {examResult.correct}/{examResult.total} · প্রাপ্ত নম্বর {examResult.marks}/{examResult.totalMarks}</div>}
      {activeExam&&<div className="card pad stack exam-runner"><div className="row between"><h2>{activeExam.exam.title?.bn||activeExam.exam.title?.en||'পরীক্ষা'}</h2><span className="pill pill-upcoming">{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</span></div>{activeExam.questions.map((q:any,i:number)=><fieldset className="question-block" key={i}><legend>{i+1}. {q.question}</legend>{q.options.map((option:string,j:number)=><label className="answer-option" key={j}><input type="radio" name={'question-'+i} checked={answers[i]===j} onChange={()=>setAnswers(prev=>prev.map((v,k)=>k===i?j:v))}/>{option}</label>)}</fieldset>)}<button className="btn lg" disabled={busy||remaining===0} onClick={submitExam}>উত্তর জমা দিন</button></div>}
      <p className="muted">সহায়তা: official.fyc2021@gmail.com · WhatsApp +880 1328-791850</p>
    </div>
  </>;
}
