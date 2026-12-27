import { useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import api from '../services/api'
export default function Categories(){
 const [items,setItems]=useState([]),[name,setName]=useState(''),[type,setType]=useState('Expense'),[error,setError]=useState('')
 const load=()=>api.get('/categories').then(r=>setItems(r.data)).catch(()=>setError('Could not load categories.'))
 useEffect(()=>{load()},[])
 const add=async e=>{e.preventDefault();try{await api.post('/categories',{name,type});setName('');load()}catch(err){setError(err.response?.data?.message||'Could not add category.')}}
 const del=async id=>{if(!confirm('Delete this category? It may be in use by a transaction or budget.'))return;try{await api.delete(`/categories/${id}`);load()}catch(e){setError(e.response?.data?.message||'Category is in use and cannot be deleted.')}}
 return <><header className="page-header"><div><p className="eyebrow">ORGANIZE</p><h1>Categories</h1><p className="muted">Group your income and expenses.</p></div></header>{error&&<div className="error">{error}</div>}<div className="panel"><h3>Add category</h3><form className="inline-form" onSubmit={add}><input required maxLength="50" placeholder="Category name" value={name} onChange={e=>setName(e.target.value)}/><select value={type} onChange={e=>setType(e.target.value)}><option>Expense</option><option>Income</option></select><button className="btn"><Plus size={16}/> Add</button></form></div><div className="category-grid">{items.map(c=><div className="panel category-item" key={c.categoryId}><div><b>{c.name}</b><small>{c.type}</small></div><button className="icon-btn danger-text" onClick={()=>del(c.categoryId)}><Trash2 size={17}/></button></div>)}</div></>
}
