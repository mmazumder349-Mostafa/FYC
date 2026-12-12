/** Firebase-backed domain types and read-only client cache. No seed records or browser database. */
export type L = { bn: string; en: string };
export const L = (bn: string, en: string): L => ({ bn, en });
export type Subject = 'math' | 'iq' | 'science' | 'english' | 'general';
export type Category = 'primary' | 'junior' | 'secondary' | 'higher';
export interface Exam { id:string;title:L;summary:L;subjects:Subject[];level:'district'|'upazila';classMin:number;classMax:number;regDeadline:string;examDate:string;time:string;durationMin:number;fee:number;totalMarks:number;syllabus:L[];rules:L[];includes:L[];published:boolean;publishAt?:string|null;active?:boolean }
export interface Registration { roll:string;examId:string;nameBn:string;nameEn:string;cls:number;school:string;upazila:string;center:string;mobile:string;photo:string;txn:string;verified:boolean;marks:number|null;createdAt:string;source?:'online'|'offline'|'sample';uid?:string;status?:string;paymentApproved?:boolean }
export type NoticeCategory='routine'|'seat'|'result'|'general';
export interface Notice {id:string;category:NoticeCategory;title:L;body:L;date:string}
export interface BankItem {id:string;kind:'paper'|'syllabus';subject:Subject;title:L;classes:string;year:number;content:string}
export interface SeatPlan {id:string;examId:string;center:string;room:string;from:number;to:number}
export interface EventItem {id:string;title:L;date:string;time:string;venue:L;upazila:string;overview:L;highlights:L[];flagship:boolean;active?:boolean}
export interface GalleryItem {id:string;caption:L;image:string}
export interface MockQuestion {q:L;options:L[];answer:number;why:L}
export interface MockSet {id:string;subject:Subject;title:L;minutes:number;questions:MockQuestion[]}
export interface Score {setId:string;name:string;score:number;total:number;seconds:number}
export interface EventRsvp {eventId:string;name:string;mobile:string;upazila:string}
export interface Database {exams:Exam[];registrations:Registration[];notices:Notice[];bank:BankItem[];seats:SeatPlan[];events:EventItem[];gallery:GalleryItem[];scores:Score[];rsvps:EventRsvp[];mockSets:MockSet[]}
export const UPAZILAS:{id:string;name:L}[]=[{id:'sadar',name:L('ফেনী সদর','Feni Sadar')},{id:'fulgazi',name:L('ফুলগাজী','Fulgazi')},{id:'parshuram',name:L('পরশুরাম','Parshuram')},{id:'chhagalnaiya',name:L('ছাগলনাইয়া','Chhagalnaiya')},{id:'daganbhuiyan',name:L('দাগনভূঞা','Daganbhuiyan')},{id:'sonagazi',name:L('সোনাগাজী','Sonagazi')}];
export const CENTERS:{id:string;upazila:string;name:L}[]=[];
export const SUBJECTS:Record<Subject,L>={math:L('গণিত','Mathematics'),iq:L('আইকিউ ও লজিক','IQ & Logic'),science:L('বিজ্ঞান ও STEM','Science & STEM'),english:L('ইংরেজি ও ভাষা','English & Language'),general:L('বৃত্তি ও সাধারণ','Scholarship & General')};
export const CATEGORIES:{id:Category;min:number;max:number;name:L}[]=[{id:'primary',min:3,max:5,name:L('প্রাথমিক (৩য়–৫ম)','Primary (Class 3–5)')},{id:'junior',min:6,max:8,name:L('জুনিয়র (৬ষ্ঠ–৮ম)','Junior (Class 6–8)')},{id:'secondary',min:9,max:10,name:L('মাধ্যমিক (৯ম–১০ম)','Secondary (Class 9–10)')},{id:'higher',min:11,max:12,name:L('উচ্চ মাধ্যমিক (১১–১২)','Higher Secondary (11–12)')}];
export const categoryOf=(cls:number)=>CATEGORIES.find(c=>cls>=c.min&&cls<=c.max)??CATEGORIES[0];
export const MOCK_SETS:MockSet[]=[];
let cache:Database={exams:[],registrations:[],notices:[],bank:[],seats:[],events:[],gallery:[],scores:[],rsvps:[],mockSets:[]};let version=0;const listeners=new Set<()=>void>();const notify=()=>{version++;listeners.forEach(fn=>fn());};
export const uid=()=>crypto.randomUUID();
export const rollNumber=(roll:string)=>{const m=/(?:^|-)(\d+)$/.exec(String(roll??'').trim());const n=m?Number(m[1]):NaN;return Number.isSafeInteger(n)&&n>=0?n:0;};
export function normalizeRoll(input:string){const ascii=String(input||'').replace(/[০-৯]/g,d=>String('০১২৩৪৫৬৭৮৯'.indexOf(d)));const compact=ascii.toUpperCase().replace(/\s+/g,'');const m=compact.match(/^(?:FYC-?)?(?:(20\d{2})-?)?(\d{4,6})$/);return m?`FYC-${m[1]??new Date().getFullYear()}-${m[2]}`:ascii.trim().toUpperCase();}
export const normalizeMobile=(m:string)=>String(m||'').replace(/[০-৯]/g,d=>String('০১২৩৪৫৬৭৮৯'.indexOf(d))).replace(/[^\d]/g,'').replace(/^88/,'');
export function certificateCode(r:Registration){return `FYC-${r.roll}-${r.examId}`;}
export interface Result {reg:Registration;exam:Exam;percent:number;districtRank:number;upazilaRank:number;participants:number;merit:boolean;code:string}
const cloudOnly=(..._args:any[]):never=>{throw new Error('This action must be performed through an authenticated Firebase service.');};
export const dataService={subscribe(fn:()=>void){listeners.add(fn);return()=>listeners.delete(fn);},getVersion:()=>version,get:()=>cache,hasPersistError:()=>false,setCollection<K extends keyof Database>(key:K,rows:Database[K]){cache={...cache,[key]:rows};notify();},exam:(id:string)=>cache.exams.find(e=>e.id===id),seatFor:(r:Registration)=>{const n=rollNumber(r.roll);return cache.seats.find(s=>s.examId===r.examId&&s.center===r.center&&n>=s.from&&n<=s.to);},result:(_roll:string):Result|null=>null,verifyCertificate:(_code:string):Result|null=>null,findRegistrations:(_term:string):Registration[]=>[],topScores:(setId:string):Score[]=>cache.scores.filter(s=>s.setId===setId).sort((a,b)=>b.score-a.score||a.seconds-b.seconds).slice(0,8),reset:cloudOnly,saveExam:cloudOnly,register:cloudOnly,updateRegistration:cloudOnly,updateMarks:cloudOnly,deleteRegistration:cloudOnly,addManualRegistration:cloudOnly,addSeat:cloudOnly,deleteSeat:cloudOnly,setPublished:cloudOnly,setPublishAt:cloudOnly,publishDueExams:cloudOnly,addNotice:cloudOnly,deleteNotice:cloudOnly,addBankItem:cloudOnly,deleteBankItem:cloudOnly,addGallery:cloudOnly,deleteGallery:cloudOnly,addScore:cloudOnly,rsvp:cloudOnly};
