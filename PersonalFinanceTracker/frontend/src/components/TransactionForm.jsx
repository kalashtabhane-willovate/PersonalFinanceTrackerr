import { useEffect, useState } from 'react'
export default function TransactionForm({ categories, initial, onSave, onCancel }) {
  const [form,setForm]=useState({title:'',amount:'',type:'Expense',categoryId:'',date:new Date().toISOString().slice(0,10),paymentMethod:'UPI',description:'',...initial})
  useEffect(()=>{ if(!form.categoryId && categories.length) setForm(f=>({...f,categoryId:String(categories.find(c=>c.type===f.type)?.categoryId || categories[0].categoryId)})) },[categories])
  const change=e=>setForm({...form,[e.target.name]:e.target.value})
  const submit=e=>{e.preventDefault();onSave({...form,amount:Number(form.amount),categoryId:Number(form.categoryId)})}
  return <form className="form-grid" onSubmit={submit}>
    <label>Title<input required maxLength="100" name="title" value={form.title} onChange={change} placeholder="e.g. Grocery shopping"/></label>
    <label>Amount (₹)<input required type="number" min="0.01" step="0.01" name="amount" value={form.amount} onChange={change}/></label>
    <label>Type<select name="type" value={form.type} onChange={e=>{const type=e.target.value;setForm(f=>({...f,type,categoryId:String(categories.find(c=>c.type===type)?.categoryId || '')}))}}><option>Expense</option><option>Income</option></select></label>
    <label>Category<select required name="categoryId" value={form.categoryId} onChange={change}>{categories.filter(c=>c.type===form.type).map(c=><option key={c.categoryId} value={c.categoryId}>{c.name}</option>)}</select></label>
    <label>Date<input required type="date" name="date" value={form.date?.slice(0,10)} onChange={change}/></label>
    <label>Payment method<select name="paymentMethod" value={form.paymentMethod} onChange={change}><option>UPI</option><option>Cash</option><option>Card</option><option>Bank Transfer</option><option>Other</option></select></label>
    <label className="wide">Description<textarea name="description" maxLength="500" value={form.description || ''} onChange={change}/></label>
    <div className="form-actions wide"><button className="btn" type="submit">Save transaction</button><button className="btn secondary" type="button" onClick={onCancel}>Cancel</button></div>
  </form>
}
