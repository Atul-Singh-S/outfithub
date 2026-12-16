import { Link } from 'react-router-dom'
import { cap, money } from '../utils'
import Img from './Img'

const label = (p) => <span className="px-4 text-center font-display text-2xl italic text-muted/80">{p.name}</span>

// Clean card used in the main product grid.
export default function ProductCard({ product }) {
  return (
    <Link to={`/product/${product.id}`} className="group block">
      <div className="relative overflow-hidden rounded-xl">
        <Img src={product.image_url} alt={product.name} fallback={label(product)} className="aspect-[3/4] w-full transition duration-500 group-hover:scale-105" />
        {product.stock === 0 && (
          <span className="absolute left-3 top-3 rounded bg-bg/90 px-2 py-0.5 text-[11px] uppercase tracking-wide">Sold out</span>
        )}
      </div>
      <p className="eyebrow mt-3">{cap(product.category)}</p>
      <h3 className="text-xl leading-snug">{product.name}</h3>
      <p className="text-sm">{money(product.price)}</p>
    </Link>
  )
}

// Image-first tile with text on top, used in "This week's edit".
export function EditTile({ product, big = false }) {
  return (
    <Link
      to={`/product/${product.id}`}
      className={`group relative block overflow-hidden rounded-2xl ${big ? 'col-span-2 aspect-[4/3] md:row-span-2 md:aspect-auto' : 'aspect-[3/4]'}`}
    >
      <Img src={product.image_url} alt={product.name} fallback={label(product)} className="absolute inset-0 h-full w-full transition duration-700 group-hover:scale-105" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-4 text-white md:p-5">
        <p className={`font-display italic leading-tight ${big ? 'text-3xl' : 'text-xl'}`}>{product.name}</p>
        {big && <p className="mt-1 line-clamp-2 max-w-md text-sm text-white/80">{product.description}</p>}
        <p className="mt-1 text-sm text-white/90">{money(product.price)}</p>
      </div>
    </Link>
  )
}
