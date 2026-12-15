import { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { useApp } from '../lib/app';
import { PageHead } from '../components/ui';

type Bilingual = { bn?: string; en?: string } | string;
type Article = { id:string; title:Bilingual; excerpt?:Bilingual; body?:Bilingual; content?:Bilingual; coverImage?:string; category?:Bilingual; author?:string; publishedAt?:any; date?:string; published?:boolean };
const value=(v:Bilingual|undefined,lang:'bn'|'en')=>typeof v==='string'?v:(v?.[lang]||v?.en||v?.bn||'');
const dateOf=(v:any)=>{if(!v)return '';const d=v?.toDate?v.toDate():new Date(v);return Number.isNaN(+d)?'':d.toLocaleDateString('bn-BD',{day:'numeric',month:'long',year:'numeric'});};

export default function Articles({param}:{param:string}){
 const {t,lang}=useApp();const [items,setItems]=useState<Article[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState('');
 useEffect(()=>{if(!db){setLoading(false);setError(t('ডাটাবেস সংযোগ পাওয়া যায়নি।','Database connection is unavailable.'));return;}
  return onSnapshot(query(collection(db,'articles'),where('published','==',true)),snap=>{setItems(snap.docs.map(d=>({id:d.id,...d.data()} as Article)).sort((a,b)=>{const av=a.publishedAt?.toMillis?.() ?? (Date.parse(a.date||'') || 0);const bv=b.publishedAt?.toMillis?.() ?? (Date.parse(b.date||'') || 0);return bv-av;}));setLoading(false);setError('');},e=>{setError(e.message);setLoading(false);});
 },[]);
 const article=useMemo(()=>items.find(x=>x.id===param),[items,param]);
 if(param&&article)return <><PageHead title={value(article.title,lang)} sub={value(article.category,lang)||t('FYC প্রকাশনা','FYC publication')}/><article className="wrap section article-detail"><a className="article-back" href="#articles">← {t('সব আর্টিকেল','All articles')}</a>{article.coverImage&&<img className="article-cover" src={article.coverImage} alt="" loading="lazy"/>}<div className="article-meta">{article.author&&<span>{article.author}</span>}{dateOf(article.publishedAt||article.date)&&<time>{dateOf(article.publishedAt||article.date)}</time>}</div><div className="article-body">{value(article.body||article.content,lang)||value(article.excerpt,lang)}</div></article></>;
 return <><PageHead title={t('আর্টিকেল ও জ্ঞানচর্চা','Articles & Ideas')} sub={t('গণিত, যুক্তি, অলিম্পিয়াড প্রস্তুতি এবং FYC-এর শিক্ষামূলক প্রকাশনা।','Mathematics, logical thinking, olympiad preparation and educational stories from FYC.')}/><section className="wrap section"><div className="article-intro"><span className="eyebrow">FYC · THINK · LEARN · GROW</span><h2>{t('জিজ্ঞাসা থেকে আবিষ্কার','From Curiosity to Discovery')}</h2><p>{t('সমস্যা সমাধান, গণিতচর্চা ও শিক্ষার্থীদের অভিজ্ঞতা নিয়ে প্রকাশিত লেখা পড়ুন।','Explore articles on problem-solving, mathematical thinking and student experiences.')}</p></div>{loading?<p className="empty">{t('আর্টিকেল লোড হচ্ছে…','Loading articles…')}</p>:error?<p className="notice-warn">{error}</p>:!items.length?<p className="empty">{t('এখনো কোনো আর্টিকেল প্রকাশিত হয়নি।','No articles have been published yet.')}</p>:<div className="article-grid">{items.map(item=><article className="article-card" key={item.id}>{item.coverImage?<img src={item.coverImage} alt="" loading="lazy"/>:<div className="article-art"><span>∑</span><small>FYC / IDEAS</small></div>}<div className="article-card-content">{value(item.category,lang)&&<span className="article-category">{value(item.category,lang)}</span>}<h3><a href={'#articles.'+item.id}>{value(item.title,lang)}</a></h3><p>{value(item.excerpt,lang)||value(item.body||item.content,lang).slice(0,170)}</p><div className="article-card-foot"><span>{dateOf(item.publishedAt||item.date)}</span><a href={'#articles.'+item.id}>{t('পড়ুন','Read article')} ↗</a></div></div></article>)}</div>}</section></>;
}
