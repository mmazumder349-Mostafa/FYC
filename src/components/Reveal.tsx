import { useEffect, useRef, type ReactNode } from 'react';
export default function Reveal({children,className=''}:{children:ReactNode;className?:string}){
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const el=ref.current;if(!el)return;
  if(!('IntersectionObserver' in window)){el.classList.add('is-visible');return;}
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}}),{threshold:0.12,rootMargin:'0px 0px -36px 0px'});
  observer.observe(el);return()=>observer.disconnect();
 },[]);
 return <div ref={ref} className={`reveal ${className}`}>{children}</div>;
}
