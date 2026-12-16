import { useCallback, useEffect, useState } from 'react'
import api, { errMsg } from '../api/client'
import { CATEGORIES, cap, money } from '../utils'

const EMPTY = { name: '', description: '', price: '', category: 'men', sizes: '', colors: '', stock: '', image_url: '' }
const list = (s) => s.split(',').map((x) => x.trim()).filter(Boolean)
const PAGE = 15
const LOW = 5

// Stock number you can edit right in the table; saves on Enter or when you click away.
function StockCell({ product, onSaved, onError }) {
  const [val, setVal] = useState(String(product.stock))
  useEffect(() => setVal(String(product.stock)), [product.stock])

  const save = async () => {
    const n = Number(val)
    if (val === '' || !Number.isInteger(n) || n < 0) return setVal(String(product.stock))
    if (n === product.stock) return
    try { await api.put(`/products/${product.id}`, { stock: n }); onSaved() }
    catch (e) { onError(errMsg(e)); setVal(String(product.stock)) }
  }

  return (
    <input
      type="number" min="0" value={val} className="input !w-20 !py-1"
      onChange={(e) => setVal(e.target.value)} onBlur={save}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
    />
  )
}

export default function Admin() {
  const [products, setProducts] = useState([])
  const [stats, setStats] = useState(null)
  const [hasNext, setHasNext] = useState(false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all') // all | low | out
  const [lowFirst, setLowFirst] = useState(false)
  const [page, setPage] = useState(0)
  const [tick, setTick] = useState(0)
  const [loading, setLoading] = useState(true)

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const reload = () => setTick((t) => t + 1)

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true)
      api.get('/products', {
        params: {
          limit: PAGE + 1, skip: page * PAGE, search: search || undefined,
          max_stock: filter === 'out' ? 0 : filter === 'low' ? LOW : undefined,
          sort: lowFirst ? 'stock_asc' : 'newest',
        },
      })
        .then((r) => { setProducts(r.data.slice(0, PAGE)); setHasNext(r.data.length > PAGE) })
        .catch((e) => setError(errMsg(e)))
        .finally(() => setLoading(false))
      api.get('/products/stats').then((r) => setStats(r.data)).catch(() => {})
    }, 300)
    return () => clearTimeout(t)
  }, [search, filter, lowFirst, page, tick])

  const changeFilter = (f) => { setFilter(f); setPage(0) }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    const payload = {
      name: form.name, description: form.description, price: Number(form.price), category: form.category,
      sizes: list(form.sizes), colors: list(form.colors), stock: Number(form.stock || 0), image_url: form.image_url || null,
    }
    try {
      if (editingId) await api.put(`/products/${editingId}`, payload)
      else await api.post('/products', payload)
      setForm(EMPTY); setEditingId(null); setShowForm(false); reload()
    } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }

  const edit = (p) => {
    setEditingId(p.id); setShowForm(true)
    setForm({ ...p, price: String(p.price), stock: String(p.stock), sizes: p.sizes.join(', '), colors: p.colors.join(', '), image_url: p.image_url || '' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const closeForm = () => { setShowForm(false); setEditingId(null); setForm(EMPTY) }

  const del = async (p) => {
    if (!window.confirm(`Delete "${p.name}"?`)) return
    try { await api.delete(`/products/${p.id}`); reload() } catch (err) { setError(errMsg(err)) }
  }

  const tab = (active) => `rounded-md border px-3 py-1.5 text-sm transition ${active ? 'border-ink bg-ink text-bg' : 'border-line hover:border-ink'}`
  const stockTag = (n) => n === 0
    ? <span className="rounded bg-red-100 px-2 py-0.5 text-xs text-red-700 dark:bg-red-950 dark:text-red-300">Sold out</span>
    : n <= LOW ? <span className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-300">Low</span> : null

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-4xl md:text-5xl">Product <em className="italic">admin</em></h1>
        {!showForm && <button className="btn btn-primary" onClick={() => setShowForm(true)}>＋ Add product</button>}
      </div>

      {stats && (
        <div className="grid grid-cols-3 gap-3">
          <button onClick={() => changeFilter('all')} className="card p-4 text-left hover:border-ink">
            <p className="eyebrow">Products</p><p className="font-display text-3xl">{stats.total}</p>
          </button>
          <button onClick={() => changeFilter('low')} className="card p-4 text-left hover:border-ink">
            <p className="eyebrow">Low stock (≤ {stats.low_stock_threshold})</p><p className="font-display text-3xl text-amber-700 dark:text-amber-400">{stats.low_stock}</p>
          </button>
          <button onClick={() => changeFilter('out')} className="card p-4 text-left hover:border-ink">
            <p className="eyebrow">Sold out</p><p className="font-display text-3xl text-red-700 dark:text-red-400">{stats.out_of_stock}</p>
          </button>
        </div>
      )}

      {showForm && (
        <form onSubmit={submit} className="card grid gap-4 p-5 sm:grid-cols-2">
          <h2 className="text-3xl sm:col-span-2">{editingId ? 'Edit product' : 'Add a product'}</h2>
          <div><label className="label">Name</label><input className="input" required value={form.name} onChange={set('name')} /></div>
          <div>
            <label className="label">Category</label>
            <select className="input" value={form.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c} value={c}>{cap(c)}</option>)}</select>
          </div>
          <div><label className="label">Price (₹)</label><input className="input" type="number" min="1" step="0.01" required value={form.price} onChange={set('price')} /></div>
          <div><label className="label">Stock</label><input className="input" type="number" min="0" required value={form.stock} onChange={set('stock')} /></div>
          <div><label className="label">Sizes (comma separated)</label><input className="input" placeholder="S, M, L" value={form.sizes} onChange={set('sizes')} /></div>
          <div><label className="label">Colors (comma separated)</label><input className="input" placeholder="Black, White" value={form.colors} onChange={set('colors')} /></div>
          <div className="sm:col-span-2"><label className="label">Image URL (optional)</label><input className="input" placeholder="/products/my-photo.jpg or https://…" value={form.image_url} onChange={set('image_url')} /></div>
          <div className="sm:col-span-2"><label className="label">Description</label><textarea className="input" rows={3} value={form.description} onChange={set('description')} /></div>
          <div className="flex gap-2 sm:col-span-2">
            <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : editingId ? 'Save changes' : 'Add product'}</button>
            <button type="button" className="btn btn-outline" onClick={closeForm}>Cancel</button>
          </div>
        </form>
      )}

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>}

      <div className="flex flex-wrap items-center gap-3">
        <input className="input !w-full sm:!w-64" placeholder="Search by name…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0) }} />
        <button className={tab(filter === 'all')} onClick={() => changeFilter('all')}>All</button>
        <button className={tab(filter === 'low')} onClick={() => changeFilter('low')}>Needs restock (≤ {LOW})</button>
        <button className={tab(filter === 'out')} onClick={() => changeFilter('out')}>Sold out</button>
        <label className="ml-auto flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={lowFirst} onChange={(e) => { setLowFirst(e.target.checked); setPage(0) }} /> Lowest stock first
        </label>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr><th className="p-3">Name</th><th className="p-3">Category</th><th className="p-3">Price</th><th className="p-3">Stock (click to edit)</th><th className="p-3" /></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="p-6 text-center text-muted">Loading…</td></tr>}
            {!loading && products.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-muted">No products match.</td></tr>}
            {!loading && products.map((p) => (
              <tr key={p.id} className={`border-b border-line last:border-0 ${p.stock === 0 ? 'bg-red-50/60 dark:bg-red-950/20' : ''}`}>
                <td className="p-3 font-medium">{p.name}</td>
                <td className="p-3">{cap(p.category)}</td>
                <td className="p-3">{money(p.price)}</td>
                <td className="p-3"><div className="flex items-center gap-2"><StockCell product={p} onSaved={reload} onError={setError} />{stockTag(p.stock)}</div></td>
                <td className="p-3"><div className="flex gap-2">
                  <button className="btn btn-outline !py-1" onClick={() => edit(p)}>Edit</button>
                  <button className="btn btn-danger !py-1" onClick={() => del(p)}>Delete</button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm">
        <button className="btn btn-outline !py-1" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>← Previous</button>
        <span className="text-muted">Page {page + 1}</span>
        <button className="btn btn-outline !py-1" disabled={!hasNext} onClick={() => setPage((p) => p + 1)}>Next →</button>
      </div>
    </div>
  )
}
