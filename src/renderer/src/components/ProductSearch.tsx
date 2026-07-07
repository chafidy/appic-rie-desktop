import React, { useEffect, useRef, useState } from 'react'
import type { Product } from '@shared/types'
import { formatAriary } from '../lib/format'

interface ProductSearchProps {
  onSelect: (product: Product) => void
}

export const ProductSearch: React.FC<ProductSearchProps> = ({ onSelect }) => {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Product[]>([])
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    let cancelled = false
    async function run(): Promise<void> {
      if (query.trim().length === 0) {
        setResults([])
        return
      }
      const byBarcode = await window.api.catalog.getByBarcode(query.trim())
      if (byBarcode && !cancelled) {
        onSelect(byBarcode)
        setQuery('')
        setResults([])
        return
      }
      const products = await window.api.catalog.search(query, 10)
      if (!cancelled) {
        setResults(products)
        setActiveIndex(0)
      }
    }
    const timeout = setTimeout(run, 150)
    return () => {
      cancelled = true
      clearTimeout(timeout)
    }
  }, [query])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault()
      onSelect(results[activeIndex])
      setQuery('')
      setResults([])
    } else if (e.key === 'Escape') {
      setQuery('')
      setResults([])
    }
  }

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Scanner un code-barres ou rechercher un produit…"
        className="w-full border rounded-lg px-4 py-3 text-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
      />
      {results.length > 0 && (
        <ul className="absolute z-10 w-full bg-white border rounded-lg mt-1 shadow-lg max-h-96 overflow-y-auto">
          {results.map((product, index) => (
            <li
              key={product.id}
              onMouseDown={() => {
                onSelect(product)
                setQuery('')
                setResults([])
              }}
              className={`px-4 py-3 flex justify-between items-center cursor-pointer ${
                index === activeIndex ? 'bg-primary-50' : 'hover:bg-gray-50'
              }`}
            >
              <div>
                <div className="font-medium">{product.nom}</div>
                <div className="text-xs text-gray-500">
                  {product.categorie ?? 'Sans catégorie'} · Stock : {product.qty_on_hand} {product.unite}
                </div>
              </div>
              <div className="font-semibold">
                {formatAriary(product.prix_ttc)}
                <span className="text-xs text-gray-400 font-normal"> / {product.unite}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
