import { ArrowUpRight } from 'lucide-react';
import type { Page } from '../../types';
import Brand from './Brand'; import Button from '../ui/Button';
export default function TopNav({go}:{go:(p:Page)=>void}){return <header className="topnav"><Brand onClick={()=>go('home')}/><nav><a href="#how">How it works</a><a href="#network">The founder network</a><button onClick={()=>go('login')}>Log in</button><Button onClick={()=>go('signup')}>Get started <ArrowUpRight size={18}/></Button></nav></header>}
