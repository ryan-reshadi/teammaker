import {useEffect,useRef} from 'react';
import {mountVisitAnalytics} from './visit-analytics.mjs';
export function VisitAnalytics({eligible}:{eligible:boolean}) {
  const panel=useRef<HTMLElement>(null);
  const current=useRef(eligible);
  current.current=eligible;
  useEffect(()=>{if(eligible)return mountVisitAnalytics('teammaker-seven.vercel.app',panel.current,()=>current.current);},[eligible]);
  if(!eligible)return null;
  return (<aside ref={panel} className="visit-analytics" hidden aria-label="Optional anonymous visit counting"><p>Help estimate site visits. If you allow, Vercel Web Analytics counts one public landing visit (device/browser and general location); your workspace and activity are not collected. Off by default on every visit. Keep off remembers your refusal in this browser.</p><button type="button" data-visit-allow>Allow one visit</button> <button type="button" data-visit-off>Keep off</button><p data-visit-status role="status"/></aside>);
}
