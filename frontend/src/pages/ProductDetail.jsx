import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api, { errMsg } from '../api/client'
import Img from '../components/Img'
import Spinner from '../components/Spinner'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { cap, money } from '../utils'

export default function ProductDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const { add } = useCart()
  const navigate = useNavigate()
  const [product, setProduct] = useState(null)
  const [error, setError] = useState('')
  const [size, setSize] = useState('')
  const [color, setColor] = useState('')
  const [qty, setQty] = useState(1)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)

  useEffect(() => {
    setError('')
    setProduct(null)
    api.get(`/products/${id}`)
      .then((r) => { setProduct(r.data); setSize(r.data.sizes[0] || ''); setColor(r.data.colors[0] || '') })
      .catch((e) => setError(errMsg(e)))
  }, [id])

  if (error) return <p className="py-16 text-center text-red-600">{error} <Link className="underline" to="/">Back to shop</Link></p>
  if (!product) return <Spinner />

  const addToCart = async () => {
    if (!user) return navigate('/login', { state: { from: `/product/${id}` } })
    setBusy(true); setMsg(null)
    try {
      await add({ product_id: product.id, size, color, quantity: qty })
      setMsg({ ok: true, text: 'Added to your bag ✓' })
    } catch (e) {
      setMsg({ ok: false, text: errMsg(e) })
    } finally { setBusy(false) }
  }

  const pill = (active) => `min-w-[2.75rem] rounded-md border px-3 py-2 text-sm transition ${active ? 'border-ink bg-ink text-bg' : 'border-line hover:border-ink'}`

  return (
    <div className="grid gap-10 md:grid-cols-2">
      <Img
        src={product.image_url} alt={product.name}
        fallback={<span className="px-6 text-center font-display text-4xl italic text-muted/80">{product.name}</span>}
        className="aspect-[4/5] w-full rounded-2xl"
      />
      <div className="md:pt-6">
        <p className="eyebrow">{cap(product.category)}</p>
        <h1 className="mt-2 text-4xl leading-tight md:text-5xl">{product.name}</h1>
        <p className="mt-3 text-xl">{money(product.price)}</p>
        <p className="mt-5 text-muted">{product.description}</p>

        {product.sizes.length > 0 && (
          <div className="mt-8">
            <p className="label">Size</p>
            <div className="flex flex-wrap gap-2">{product.sizes.map((s) => <button key={s} className={pill(size === s)} onClick={() => setSize(s)}>{s}</button>)}</div>
          </div>
        )}
        {product.colors.length > 0 && (
          <div className="mt-5">
            <p className="label">Color</p>
            <div className="flex flex-wrap gap-2">{product.colors.map((c) => <button key={c} className={pill(color === c)} onClick={() => setColor(c)}>{c}</button>)}</div>
          </div>
        )}

        <div className="mt-5 flex items-center gap-3">
          <p className="label !mb-0">Qty</p>
          <input type="number" min="1" max={Math.max(1, Math.min(20, product.stock))} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} className="input !w-20" />
          <span className="text-sm text-muted">{product.stock > 0 ? `${product.stock} in stock` : 'Sold out'}</span>
        </div>

        <button className="btn btn-primary mt-8 w-full py-3" disabled={busy || product.stock === 0} onClick={addToCart}>
          {busy ? 'Adding…' : user ? 'Add to bag' : 'Sign in to add to bag'}
        </button>
        {msg && <p className={`mt-3 text-sm ${msg.ok ? 'text-green-700 dark:text-green-400' : 'text-red-600'}`}>{msg.text} {msg.ok && <Link to="/cart" className="underline">View bag</Link>}</p>}
      </div>
    </div>
  )
}
