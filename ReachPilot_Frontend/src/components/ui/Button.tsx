import type { ReactNode, ButtonHTMLAttributes } from 'react';
type Props = ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'primary'|'text'|'light'|'outline'; children: ReactNode };
export default function Button({kind='primary',className='',children,...props}:Props){ return <button className={`btn ${kind} ${className}`} {...props}>{children}</button>; }
