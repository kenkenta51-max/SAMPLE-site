import * as React from "react"
import { ArrowRight, Menu, ShoppingBag, Trash2, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { brand, nav } from "@/data/product"
import { formatPrice } from "@/components/ui/sneaker-product-hero"
import { ButtonLink } from "@/components/ui/button"
import { Reveal } from "@/components/ui/reveal"

export type CartItem = { id: string; colour: string; swatch: string; src: string; size: string; price: number; qty: number }

/* ------------------------------------------------------------------ logo */
export function Logo({ className, invert = false }: { className?: string; invert?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 46 28" className="h-6 w-auto" aria-hidden="true">
        <path d="M0 28 24 0h14L14 28z" fill="var(--primary)" />
        <path d="M22 28 34 14h10L32 28z" fill={invert ? "#fff" : "var(--ink)"} />
      </svg>
      <span className="font-display text-[26px] leading-none tracking-[0.06em]">{brand.name}</span>
      <span className={cn("hidden text-[10px] font-bold tracking-[0.3em] sm:inline lg:hidden xl:inline", invert ? "text-white/60" : "text-muted-foreground")}>
        RUNNING
      </span>
    </span>
  )
}

/* -------------------------------------------------------- diagonal bars */
type Bar = { l?: string; r?: string; t?: string; b?: string; w: string; h: string; c: string; rot?: number }
/** A cluster of slanted bars — the graphic motif of the launch film. */
export function Bars({ bars, className }: { bars: Bar[]; className?: string }) {
  return (
    <span className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)} aria-hidden="true">
      {bars.map((b, i) => (
        <span
          key={i}
          className="bar"
          style={{ left: b.l, right: b.r, top: b.t, bottom: b.b, width: b.w, height: b.h, background: b.c, ["--r" as string]: `${b.rot ?? -58}deg` }}
        />
      ))}
    </span>
  )
}

/* -------------------------------------------------------------- heading */
export function SectionHeading({
  no,
  en,
  jp,
  lead,
  tone = "light",
  align = "left",
  className,
}: {
  no: string
  en: React.ReactNode
  jp: string
  lead?: React.ReactNode
  tone?: "light" | "dark"
  align?: "left" | "center"
  className?: string
}) {
  const dark = tone === "dark"
  return (
    <div className={cn(align === "center" && "mx-auto text-center", className)}>
      <Reveal className={cn("flex items-center gap-3 text-xs font-bold tracking-[0.28em]", align === "center" && "justify-center", dark ? "text-white/70" : "text-primary")}>
        <span className="font-display text-base tracking-[0.1em]">{no}</span>
        <span className={cn("h-px w-10", dark ? "bg-white/50" : "bg-primary")} />
        <span>{typeof en === "string" ? en : null}</span>
      </Reveal>
      <Reveal delay={80}>
        <h2 className={cn("font-head mt-5 text-[clamp(1.7rem,3.6vw,3rem)]", dark ? "text-white" : "text-ink")}>{jp}</h2>
      </Reveal>
      {lead && (
        <Reveal delay={160}>
          <p className={cn("mt-5 max-w-[40em] text-[15px] leading-[2]", align === "center" && "mx-auto", dark ? "text-white/75" : "text-muted-foreground")}>{lead}</p>
        </Reveal>
      )}
    </div>
  )
}

/* ------------------------------------------------------ announcement bar */
export function AnnouncementBar() {
  return (
    <div className="bg-ink text-white">
      <p className="mx-auto flex h-9 max-w-[1440px] items-center justify-center gap-3 px-4 text-[11px] font-medium tracking-[0.12em] sm:text-xs">
        <span className="bg-primary px-2 py-0.5 text-[10px] font-bold tracking-[0.2em]">NEW</span>
        <span className="truncate">EDGE TR-1 発売中 — 全国送料無料・30日間サイズ交換無料</span>
      </p>
    </div>
  )
}

/* ---------------------------------------------------------------- header */
export function Header({ cart, onRemove }: { cart: CartItem[]; onRemove: (id: string) => void }) {
  const [menu, setMenu] = React.useState(false)
  const [bag, setBag] = React.useState(false)
  const [bump, setBump] = React.useState(false)
  const count = cart.reduce((n, i) => n + i.qty, 0)
  const total = cart.reduce((n, i) => n + i.qty * i.price, 0)

  // The badge pops whenever something is added.
  const prev = React.useRef(count)
  React.useEffect(() => {
    if (count > prev.current) {
      setBump(true)
      const t = window.setTimeout(() => setBump(false), 450)
      prev.current = count
      return () => window.clearTimeout(t)
    }
    prev.current = count
  }, [count])

  React.useEffect(() => {
    const open = menu || bag
    document.documentElement.style.overflow = open ? "hidden" : ""
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false)
        setBag(false)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("keydown", onKey)
      document.documentElement.style.overflow = ""
    }
  }, [menu, bag])

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-white/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-6 px-5 lg:px-10">
          <a href="#top" aria-label={`${brand.full} トップへ`}>
            <Logo />
          </a>
          <nav className="hidden lg:block" aria-label="メインナビゲーション">
            <ul className="flex items-center gap-5 xl:gap-8">
              {nav.map((n) => (
                <li key={n.href}>
                  <a
                    href={n.href}
                    className="group relative block py-2 text-[11px] font-bold tracking-[0.14em] text-ink transition-colors hover:text-primary xl:text-[12px] xl:tracking-[0.18em]"
                  >
                    {n.label}
                    <span className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-primary transition-transform duration-300 group-hover:scale-x-100" />
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center gap-2">
            <ButtonLink href="#top" variant="primary" className="hidden h-10 px-5 text-xs sm:inline-flex lg:px-4">
              購入する
              <ArrowRight className="size-4 transition-transform group-hover/btn:translate-x-1" />
            </ButtonLink>
            <button
              type="button"
              onClick={() => setBag(true)}
              className="relative grid size-11 place-items-center text-ink transition-colors hover:text-primary"
              aria-label={`カートを開く（${count}点）`}
            >
              <ShoppingBag className="size-[22px]" strokeWidth={1.8} />
              <span
                className={cn(
                  "absolute right-0.5 top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-white transition-transform duration-300",
                  count === 0 && "scale-0",
                  bump && "scale-150",
                )}
                aria-hidden="true"
              >
                {count}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMenu(true)}
              className="grid size-11 place-items-center text-ink lg:hidden"
              aria-label="メニューを開く"
              aria-expanded={menu}
            >
              <Menu className="size-6" />
            </button>
          </div>
        </div>
      </header>

      {/* mobile menu */}
      <div
        className={cn(
          "fixed inset-0 z-50 flex flex-col bg-primary text-white transition-[clip-path,visibility] duration-500 ease-[cubic-bezier(.7,0,.2,1)] lg:hidden",
          menu ? "visible [clip-path:inset(0)]" : "invisible [clip-path:inset(0_0_100%_0)]",
        )}
        role="dialog"
        aria-modal="true"
        aria-label="メニュー"
        aria-hidden={!menu}
      >
        <Bars
          bars={[
            { r: "-10%", b: "6%", w: "70%", h: "18px", c: "rgba(255,255,255,.18)" },
            { r: "-16%", b: "0%", w: "70%", h: "10px", c: "rgba(35,31,32,.5)" },
          ]}
        />
        <div className="relative flex h-16 items-center justify-between px-5">
          <Logo invert />
          <button type="button" onClick={() => setMenu(false)} className="grid size-11 place-items-center" aria-label="メニューを閉じる" tabIndex={menu ? 0 : -1}>
            <X className="size-7" />
          </button>
        </div>
        <ul className="relative flex-1 overflow-y-auto px-6 pt-4">
          {nav.map((n, i) => (
            <li key={n.href} className="border-b border-white/25">
              <a href={n.href} onClick={() => setMenu(false)} tabIndex={menu ? 0 : -1} className="flex items-baseline justify-between py-4">
                <span className="font-display text-[34px]">{n.label}</span>
                <span className="text-xs tracking-[0.15em] text-white/80">
                  {String(i + 1).padStart(2, "0")} / {n.jp}
                </span>
              </a>
            </li>
          ))}
        </ul>
        <div className="relative p-6">
          <ButtonLink href="#top" variant="white" size="lg" className="w-full" onClick={() => setMenu(false)} tabIndex={menu ? 0 : -1}>
            EDGE TR-1 を購入する
            <ArrowRight className="size-4" />
          </ButtonLink>
        </div>
      </div>

      {/* cart drawer */}
      <div className={cn("fixed inset-0 z-50", bag ? "visible" : "invisible")} aria-hidden={!bag}>
        <button
          type="button"
          tabIndex={-1}
          aria-label="カートを閉じる"
          onClick={() => setBag(false)}
          className={cn("absolute inset-0 bg-ink/50 transition-opacity duration-300", bag ? "opacity-100" : "opacity-0")}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="ショッピングカート"
          className={cn(
            "absolute inset-y-0 right-0 flex w-full max-w-[420px] flex-col bg-white shadow-2xl transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)]",
            bag ? "translate-x-0" : "translate-x-full",
          )}
        >
          <div className="flex h-16 items-center justify-between border-b border-border px-6">
            <p className="font-display text-2xl">
              CART <span className="ml-1 text-base text-muted-foreground">({count})</span>
            </p>
            <button type="button" onClick={() => setBag(false)} className="grid size-10 place-items-center" aria-label="カートを閉じる" tabIndex={bag ? 0 : -1}>
              <X className="size-6" />
            </button>
          </div>
          {cart.length === 0 ? (
            <div className="grid flex-1 place-items-center px-8 text-center">
              <div>
                <ShoppingBag className="mx-auto size-10 text-steel" strokeWidth={1.4} />
                <p className="font-head mt-5 text-lg">カートは空です</p>
                <p className="mt-2 text-sm text-muted-foreground">サイズとカラーを選んで「カートに入れる」を押してください。</p>
              </div>
            </div>
          ) : (
            <ul className="flex-1 divide-y divide-border overflow-y-auto px-6">
              {cart.map((it) => (
                <li key={it.id} className="flex gap-4 py-5">
                  <span className="grid h-20 w-28 flex-none place-items-center bg-muted">
                    <img src={it.src} alt="" className="w-full" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">
                      {brand.name} {brand.model}
                    </p>
                    <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="size-3 rounded-full ring-1 ring-black/15" style={{ background: it.swatch }} />
                      {it.colour.toUpperCase()} / {it.size}cm / 数量 {it.qty}
                    </p>
                    <p className="mt-2 text-sm font-bold tabular-nums">{formatPrice("¥", it.price * it.qty)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemove(it.id)}
                    className="grid size-9 flex-none place-items-center text-muted-foreground hover:text-primary"
                    aria-label={`${it.colour} ${it.size}cm を削除`}
                    tabIndex={bag ? 0 : -1}
                  >
                    <Trash2 className="size-[18px]" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="border-t border-border p-6">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-muted-foreground">小計（税込・送料無料）</span>
              <span className="font-display text-3xl tabular-nums">{formatPrice("¥", total)}</span>
            </div>
            <button type="button" disabled className="mt-5 h-14 w-full bg-ink text-sm font-bold tracking-[0.08em] text-white opacity-60" tabIndex={-1}>
              ご注文手続きへ（デモ）
            </button>
            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
              ※ 架空ブランドのサンプルサイトのため、実際の注文・決済はできません。
            </p>
          </div>
        </aside>
      </div>
    </>
  )
}

/* ---------------------------------------------------------------- footer */
export function Footer() {
  const [sent, setSent] = React.useState(false)
  const cols = [
    { h: "PRODUCT", links: ["EDGE TR-1", "テクノロジー", "サイズガイド", "お手入れ方法"] },
    { h: "SUPPORT", links: ["配送・送料", "返品・交換", "製品保証", "お問い合わせ"] },
    { h: "COMPANY", links: ["TOGIについて", "取扱店舗", "採用情報", "プレスキット"] },
  ]
  return (
    <footer className="relative overflow-hidden bg-ink text-white">
      <div className="mx-auto max-w-[1440px] px-5 pb-10 pt-20 lg:px-10">
        <div className="grid gap-14 lg:grid-cols-[1.2fr_2fr]">
          <div>
            <Logo invert />
            <p className="mt-6 max-w-sm text-sm leading-[2] text-white/70">
              ランニングレポートと新作情報を、月に2回お届けします。登録はいつでも解除できます。
            </p>
            <form
              className="mt-5 flex max-w-md"
              onSubmit={(e) => {
                e.preventDefault()
                setSent(true)
              }}
            >
              <label htmlFor="nl" className="sr-only">
                メールアドレス
              </label>
              <input
                id="nl"
                type="email"
                required
                placeholder="you@example.com"
                disabled={sent}
                className="h-12 min-w-0 flex-1 border border-white/30 bg-transparent px-4 text-sm text-white placeholder:text-white/40 focus:border-white focus:outline-none disabled:opacity-50"
              />
              <button type="submit" disabled={sent} className="h-12 flex-none bg-primary px-6 text-sm font-bold tracking-[0.1em] transition-colors hover:bg-white hover:text-primary disabled:opacity-60">
                登録
              </button>
            </form>
            <p className="mt-3 min-h-5 text-xs text-white/70" role="status">
              {sent ? "ご登録ありがとうございます（デモのため、実際には送信されません）。" : ""}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            {cols.map((c) => (
              <div key={c.h}>
                <p className="font-display text-lg tracking-[0.1em] text-white/60">{c.h}</p>
                <ul className="mt-5 space-y-3 text-sm">
                  {c.links.map((l) => (
                    <li key={l}>
                      <a href="#top" className="text-white/85 underline-offset-4 hover:text-white hover:underline">
                        {l}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <p aria-hidden="true" className="font-display pointer-events-none mt-16 select-none whitespace-nowrap text-[clamp(4rem,17vw,16rem)] leading-[0.8] text-white/[0.06]">
          TOGI RUNNING
        </p>
        <div className="mt-8 flex flex-col gap-4 border-t border-white/15 pt-6 text-[11px] leading-relaxed text-white/55 md:flex-row md:items-end md:justify-between">
          <p className="max-w-3xl">
            このサイトは架空のブランド「TOGI」を題材にしたデザインサンプルです。掲載の商品・価格・数値・レビュー・会社情報はすべてフィクションで、実際の販売・予約・決済・メール送信は行いません。商品写真・イメージ写真はAIで生成したものです。
          </p>
          <p className="flex-none tracking-[0.1em]">© 2026 TOGI RUNNING (SAMPLE)</p>
        </div>
      </div>
    </footer>
  )
}
