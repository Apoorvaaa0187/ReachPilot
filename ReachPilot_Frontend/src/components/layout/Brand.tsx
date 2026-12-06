import { Send } from 'lucide-react';
export default function Brand({onClick}:{onClick:()=>void}){return <button className="brand" onClick={onClick}><Send size={25}/><span>ReachPilot<span className="dot">.</span></span></button>}
