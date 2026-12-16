import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api, { errMsg } from '../api/client'
import Img from '../components/Img'
import { useCart } from '../context/CartContext'
import { money } from '../utils'

export default function Cart() {
  const { cart, setQuantity, remove, refresh } = useCart()
  const navigate = useNavigate()
  const [address, setAddress] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const run = async (fn) => { setError(''); try { await fn() } catch (e) { setError(errMsg(e)) } }

  const checkout = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      await api.post('/orders', { shipping_address: address })
      await refresh()
      navigate('/orders')
    } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }

  if (cart.items.length === 0) {
    return (
      <div className="py-20 text-center">
        <h1 className="text-4xl">Your bag is <em className="italic">empty</em></h1>
        <Link to="/" className="btn btn-primary mt-6">Start shopping</Link>
      </div>
    )
  }

  return (
    <div className="grid gap-10 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <h1 className="text-4xl md:text-5xl">Your <em className="italic">bag</em></h1>
        {cart.items.map((i) => (
          <div key={i.item_id} className="card flex flex-wrap items-center gap-4 p-4">
            <Img src={i.image_url} alt={i.name} className="h-24 w-20 rounded-lg" />
            <div className="min-w-[10rem] flex-1">
              <Link to={`/product/${i.product_id}`} className="font-display text-xl hover:underline">{i.name}</Link>
              <p className="text-sm text-muted">{i.size} · {i.color} · {money(i.price)} each</p>
            </div>
            <div className="flex items-center gap-2">
              <button className="btn btn-outline !px-3 !py-1" disabled={i.quantity <= 1} onClick={() => run(() => setQuantity(i.item_id, i.quantity - 1))}>−</button>
              <span className="w-6 text-center">{i.quantity}</span>
              <button className="btn btn-outline !px-3 !py-1" onClick={() => run(() => setQuantity(i.item_id, i.quantity + 1))}>+</button>
            </div>
            <div className="w-24 text-right">
              <p className="font-medium">{money(i.line_total)}</p>
              <button className="text-xs text-muted underline hover:text-red-600" onClick={() => run(() => remove(i.item_id))}>Remove</button>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={checkout} className="card h-fit space-y-4 p-6">
        <h2 className="text-3xl">Checkout</h2>
        <div className="flex justify-between border-b border-line pb-4 text-lg"><span>Total</span><span className="font-medium">{money(cart.total)}</span></div>
        <div>
          <label className="label">Shipping address</label>
          <textarea className="input" rows={3} required minLength={10} placeholder="House no, street, city, PIN" value={address} onChange={(e) => setAddress(e.target.value)} />
        </div>
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>}
        <button className="btn btn-primary w-full py-3" disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button>
      </form>
    </div>
  )
}
