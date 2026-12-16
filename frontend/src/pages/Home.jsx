import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api, { errMsg } from '../api/client'
import Img from '../components/Img'
import ProductCard, { EditTile } from '../components/ProductCard'
import Spinner from '../components/Spinner'
import { useAuth } from '../context/AuthContext'
import { CATEGORIES, cap } from '../utils'

export default function Home() {
  const [params, setParams] = useSearchParams()
  const category = params.get('category') || ''
  const { user } = useAuth()
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true)
      api.get('/products', {
        params: { category: category || undefined, search: search || undefined, min_price: minPrice || undefined, max_price: maxPrice || undefined },
      })
        .then((r) => { setProducts(r.data); setError('') })
        .catch((e) => setError(errMsg(e)))
        .finally(() => setLoading(false))
    }, 300)
    return () => clearTimeout(t)
  }, [category, search, minPrice, maxPrice])

  const pick = (c) => {
    setParams(c ? { category: c } : {})
    setTimeout(() => document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' }), 50)
  }

  const openChat = () => (user ? window.dispatchEvent(new Event('outfithub:open-chat')) : navigate('/login'))
  const filtered = category || search || minPrice || maxPrice
  const tab = (active) => `border-b pb-1 text-sm transition ${active ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'}`

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#cbb89c] to-[#8a7254]">
        <Img src="/hero.jpg" alt="" className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/30 to-transparent" />
        <div className="relative flex min-h-[26rem] flex-col justify-end p-8 text-white md:min-h-[34rem] md:p-14">
          <p className="text-[11px] uppercase tracking-[0.25em] text-white/80">New season</p>
          <h1 className="mt-3 max-w-xl text-5xl leading-[1.05] md:text-7xl">Dress well, <em className="italic">effortlessly.</em></h1>
          <p className="mt-4 max-w-md text-white/85">Everyday pieces for men, women and kids, plus an AI stylist for sizing and outfit ideas.</p>
          <a href="#shop" className="mt-7 w-fit rounded-md border border-white/80 px-7 py-2.5 text-sm tracking-wide transition hover:bg-white hover:text-black">Shop now</a>
        </div>
      </section>

      {/* Category circles */}
      <section className="my-12 flex flex-wrap justify-center gap-8 md:gap-14">
        {CATEGORIES.map((c) => (
          <button key={c} onClick={() => pick(c)} className="group flex flex-col items-center gap-3">
            <Img
              src={`/categories/${c}.jpg`} alt={cap(c)}
              fallback={<span className="font-display text-4xl italic text-muted">{cap(c)[0]}</span>}
              className="h-24 w-24 rounded-full ring-1 ring-line transition group-hover:ring-2 group-hover:ring-ink md:h-32 md:w-32"
            />
            <span className="text-sm">{cap(c)}</span>
          </button>
        ))}
      </section>

      {/* This week's edit */}
      {!filtered && !loading && products.length >= 5 && (
        <section className="mb-16">
          <p className="eyebrow">Handpicked</p>
          <h2 className="mb-6 mt-1 text-4xl md:text-5xl">This week's <em className="italic">edit</em></h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <EditTile product={products[0]} big />
            {products.slice(1, 5).map((p) => <EditTile key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* AI stylist banner */}
      <section className="relative mb-16 overflow-hidden rounded-2xl border border-line px-6 py-14 text-center text-white md:py-20">
        <Img src="/stylist-bg.jpg" alt="" className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-black/55" />
        <div className="relative">
          <p className="text-[11px] uppercase tracking-[0.2em] text-white/80">AI stylist</p>
          <h2 className="mx-auto mt-3 max-w-2xl text-4xl leading-tight md:text-5xl">Not sure what to wear? <em className="italic">Just ask.</em></h2>
          <p className="mx-auto mt-4 max-w-md text-white/85">Get outfit ideas, sizing help and order updates from our assistant.</p>
          <button className="mt-7 rounded-md border border-white/85 bg-white/10 px-6 py-2.5 text-sm font-medium tracking-wide text-white backdrop-blur-sm transition hover:bg-white hover:text-black" onClick={openChat}>Chat with the stylist</button>
        </div>
      </section>

      {/* Shop */}
      <section id="shop" className="scroll-mt-28">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-4xl md:text-5xl">{category ? cap(category) : <>Shop <em className="italic">all</em></>}</h2>
          <div className="flex gap-5">
            <button className={tab(!category)} onClick={() => pick('')}>All</button>
            {CATEGORIES.map((c) => <button key={c} className={tab(category === c)} onClick={() => pick(c)}>{cap(c)}</button>)}
          </div>
        </div>
        <div className="mb-8 grid gap-3 sm:grid-cols-4">
          <input className="input sm:col-span-2" placeholder="Search products…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <input className="input" type="number" min="0" placeholder="Min price" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} />
          <input className="input" type="number" min="0" placeholder="Max price" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
        </div>

        {loading ? <Spinner /> : error ? (
          <p className="rounded-lg bg-red-50 p-4 text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>
        ) : products.length === 0 ? (
          <p className="py-16 text-center text-muted">No products found.</p>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </section>
    </div>
  )
}
