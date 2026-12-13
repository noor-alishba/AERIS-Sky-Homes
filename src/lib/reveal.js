import { gsap, ScrollTrigger, prefersReduced } from './gsap.js'

/**
 * Scroll animations driven by data attributes inside `root`:
 *  data-reveal="up" | "words" | "clip" | "clip-x" | "stagger" | "line" | "fade"
 *  data-parallax="12"  inner image drifts while scrolling
 *  data-zoom           inner image settles from 1.2 to 1 while scrolling
 *
 * Robustness rules (these fix the "half-visible section" bug):
 *  - triggers fire early (top 92%) and are re-measured whenever an image or font finishes loading;
 *  - a watchdog completes any reveal that is on screen but has not finished, so content can never stay hidden.
 */
export function setupReveals(root) {
  if (!root) return () => {}
  const reduced = prefersReduced()
  const tweens = new Map()
  const ctx = gsap.context(() => {
    const st = (el) => ({ trigger: el, start: 'top 92%', once: true })
    root.querySelectorAll('[data-reveal]').forEach((el) => {
      const type = el.dataset.reveal
      const delay = +(el.dataset.delay || 0)
      if (reduced || !type) return
      let tw
      if (type === 'up') tw = gsap.from(el, { y: 40, opacity: 0, duration: 1.2, ease: 'expo.out', delay, scrollTrigger: st(el) })
      else if (type === 'words') tw = gsap.from(el.querySelectorAll('.sw > span'), { yPercent: 115, rotate: 3, duration: 1.2, ease: 'expo.out', stagger: 0.04, delay, scrollTrigger: st(el) })
      else if (type === 'clip') {
        tw = gsap.fromTo(el, { clipPath: 'inset(8% 10% 8% 10% round 18px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.5, ease: 'expo.inOut', delay, scrollTrigger: st(el), clearProps: 'clipPath' })
        const img = el.querySelector('img')
        if (img) gsap.from(img, { scale: 1.25, duration: 1.9, ease: 'expo.out', delay, scrollTrigger: st(el) })
      } else if (type === 'clip-x') {
        tw = gsap.fromTo(el, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.4, ease: 'expo.inOut', delay, scrollTrigger: st(el), clearProps: 'clipPath' })
        const img = el.querySelector('img')
        if (img) gsap.from(img, { scale: 1.2, xPercent: -5, duration: 1.8, ease: 'expo.out', delay, scrollTrigger: st(el) })
      } else if (type === 'stagger') tw = gsap.from(el.children, { y: 36, opacity: 0, duration: 1.05, ease: 'expo.out', stagger: 0.08, delay, scrollTrigger: st(el) })
      else if (type === 'line') tw = gsap.from(el, { scaleX: 0, transformOrigin: 'left', duration: 1.5, ease: 'expo.inOut', delay, scrollTrigger: st(el) })
      else if (type === 'fade') tw = gsap.from(el, { opacity: 0, duration: 1.4, ease: 'power2.out', delay, scrollTrigger: st(el) })
      if (tw) tweens.set(el, tw)
    })
    if (reduced) return
    root.querySelectorAll('[data-parallax]').forEach((el) => {
      const amt = +el.dataset.parallax || 10
      gsap.fromTo(el, { yPercent: -amt }, { yPercent: amt, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } })
    })
    root.querySelectorAll('[data-zoom]').forEach((el) => {
      gsap.fromTo(el, { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom 40%', scrub: true } })
    })
  }, root)

  // re-measure after late layout changes (images, fonts)
  let t
  const refresh = () => { clearTimeout(t); t = setTimeout(() => ScrollTrigger.refresh(), 160) }
  root.addEventListener('load', refresh, true)
  document.fonts?.ready.then(refresh)
  const t0 = setTimeout(() => ScrollTrigger.refresh(), 500)

  // watchdog: anything on screen must end up fully visible
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return
      const el = en.target
      setTimeout(() => {
        const tw = tweens.get(el)
        const r = el.getBoundingClientRect()
        if (tw && tw.progress() === 0 && r.top < innerHeight && r.bottom > 0) tw.play()
      }, 900)
    })
  }, { threshold: 0.15 })
  tweens.forEach((_, el) => io.observe(el))

  return () => {
    clearTimeout(t)
    clearTimeout(t0)
    io.disconnect()
    root.removeEventListener('load', refresh, true)
    ctx.revert()
  }
}
