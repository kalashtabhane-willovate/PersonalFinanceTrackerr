import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LayoutDashboard, ArrowLeftRight, Tags, Wallet, LogOut, Sun, Moon } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useEffect, useState } from 'react'
export default function Layout() {
  const { user, logout } = useAuth(), navigate = useNavigate()
  const [dark, setDark] = useState(localStorage.getItem('pft_theme') !== 'light')
  useEffect(() => { document.documentElement.dataset.theme = dark ? 'dark' : 'light'; localStorage.setItem('pft_theme', dark ? 'dark' : 'light') }, [dark])
  const links = [[ '/', 'Dashboard', LayoutDashboard ], ['/transactions','Transactions',ArrowLeftRight], ['/categories','Categories',Tags], ['/budgets','Budgets',Wallet]]
  return <div className="app-shell"><aside className="sidebar"><div className="brand">◈ FinTrack</div><nav>{links.map(([to,label,Icon])=><NavLink key={to} to={to} end={to==='/'}><Icon size={18}/>{label}</NavLink>)}</nav><div className="side-bottom"><button className="ghost full" onClick={()=>setDark(!dark)}>{dark?<Sun size={17}/>:<Moon size={17}/>} {dark?'Light mode':'Dark mode'}</button><div className="profile"><div className="avatar">{user?.fullName?.[0]?.toUpperCase() || 'U'}</div><div className="profile-name"><b>{user?.fullName || 'User'}</b><small>{user?.email}</small></div><button className="icon-btn" title="Logout" onClick={()=>{logout();navigate('/login')}}><LogOut size={17}/></button></div></div></aside><main className="main"><Outlet/></main></div>
}
