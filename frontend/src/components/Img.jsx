import { useEffect, useState } from 'react'

// Shows the picture if it loads; otherwise a soft placeholder tile.
export default function Img({ src, alt = '', className = '', fallback = null }) {
  const [failed, setFailed] = useState(!src)
  useEffect(() => setFailed(!src), [src])

  if (failed) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-[#e9dfcf] to-[#d6c6ad] dark:from-[#2b251c] dark:to-[#1d1913] ${className}`}>
        {fallback}
      </div>
    )
  }
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={`object-cover ${className}`} />
}
