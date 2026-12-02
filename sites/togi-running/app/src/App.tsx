import * as React from "react"
import type { SneakerVariant } from "@/components/ui/sneaker-product-hero"
import { variants } from "@/data/product"
import { AnnouncementBar, Footer, Header, type CartItem } from "@/components/sections/site-chrome"
import { Concept, Hero, Marquee, Scenes, Technology } from "@/components/sections/sections-top"
import { Colours, Faq, FinalCta, Guide, Spec, Story, Voices } from "@/components/sections/sections-bottom"

export default function App() {
  const [cart, setCart] = React.useState<CartItem[]>([])
  // The hero keeps its own colour state; choosing a colour further down the
  // page remounts it on that colourway.
  const [variant, setVariant] = React.useState(0)
  const [heroKey, setHeroKey] = React.useState(0)

  const add = React.useCallback((info: { variant: SneakerVariant; size: string; price: number }) => {
    const id = `${info.variant.name}-${info.size}`
    setCart((items) => {
      const hit = items.find((i) => i.id === id)
      if (hit) return items.map((i) => (i.id === id ? { ...i, qty: i.qty + 1 } : i))
      return [...items, { id, colour: info.variant.name, swatch: info.variant.swatch, src: info.variant.src, size: info.size, price: info.price, qty: 1 }]
    })
  }, [])

  const selectColour = (i: number) => {
    if (i === variant) return
    setVariant(i)
    setHeroKey((k) => k + 1)
  }

  return (
    <>
      <a href="#concept" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
        本文へスキップ
      </a>
      <AnnouncementBar />
      <Header cart={cart} onRemove={(id) => setCart((items) => items.filter((i) => i.id !== id))} />
      <main>
        <Hero variant={variant} heroKey={heroKey} onAdd={add} onVariantChange={setVariant} />
        <Marquee />
        <Concept />
        <Scenes onSelectColour={selectColour} />
        <Technology />
        <Spec />
        <Colours selected={Math.min(variant, variants.length - 1)} onSelect={selectColour} />
        <Voices />
        <Guide />
        <Story />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </>
  )
}
