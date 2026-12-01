'use client'

import { useState, useTransition, type FormEvent } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { BrainBrand } from '@/components/brain-brand'
import { loginAction, signupAction } from '@/app/(frontend)/actions'

export function AuthScreen() {
  const router = useRouter()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    setError('')
    startTransition(async () => {
      const result = mode === 'login' ? await loginAction(formData) : await signupAction(formData)
      if (!result.ok) {
        setError(result.error)
        return
      }
      router.push('/app')
      router.refresh()
    })
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f7f7f0] px-5 py-8 text-[#17204f] sm:px-8">
      <div className="pointer-events-none absolute inset-0 opacity-55 [background-image:radial-gradient(circle_at_center,rgba(23,32,79,.08)_1px,transparent_1px)] [background-size:24px_24px]" />
      <div className="pointer-events-none absolute -left-24 -top-32 h-80 w-80 rounded-full bg-[#f3b8b4]/45 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -right-24 h-96 w-96 rounded-full bg-[#8ee5df]/40 blur-3xl" />

      <div className="relative z-10 mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center">
        <div className="grid w-full overflow-hidden rounded-[34px] border border-[#17204f]/8 bg-white shadow-[0_35px_100px_rgba(23,32,79,.14)] lg:grid-cols-[1.08fr_.92fr]">
          <section className="relative hidden min-h-[680px] overflow-hidden bg-[#17204f] p-12 text-white lg:flex lg:flex-col lg:justify-between">
            <div className="pointer-events-none absolute inset-0 opacity-25 [background-image:radial-gradient(circle_at_center,#fff_1px,transparent_1px)] [background-size:25px_25px]" />
            <div className="pointer-events-none absolute right-[-70px] top-[95px] h-72 w-72 rounded-full border border-[#8ee5df]/25" />
            <div className="pointer-events-none absolute right-[-20px] top-[145px] h-44 w-44 rounded-full border border-[#f09a9f]/30" />
            <div className="relative z-10 inline-flex w-fit items-center gap-2 rounded-full border border-white/12 bg-white/8 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#8ee5df]">
              Learning, but make it fun
            </div>

            <div className="relative z-10">
              <div className="welcome-brain relative mx-auto mb-9 grid h-52 w-52 place-items-center rounded-full bg-[#f7f7f0] shadow-[0_24px_60px_rgba(0,0,0,.24)]">
                <Image
                  className="brain-sticker h-40 w-auto"
                  src="/assets/brain-box-icon.png"
                  alt=""
                  width={130}
                  height={161}
                  unoptimized
                />
                <span className="reaction-orbit reaction-orbit-one">🤓</span>
                <span className="reaction-orbit reaction-orbit-two">✨</span>
                <span className="reaction-orbit reaction-orbit-three">🧠</span>
              </div>
              <h1 className="font-display text-center text-5xl font-extrabold leading-[1.02] tracking-[-0.055em]">
                Let&apos;s make
                <br />
                learning fun.
              </h1>
              <p className="mx-auto mt-5 max-w-md text-center text-[15px] leading-7 text-white/62">
                Tiny challenges, useful skills, and just enough weirdness to keep your brain awake.
              </p>
            </div>

            <div className="relative z-10 flex items-center justify-between text-xs text-white/45">
              <span>Built for curious teams</span>
              <span>Learn · Play · Grow</span>
            </div>
          </section>

          <section className="relative z-20 flex min-h-[680px] flex-col justify-center px-7 py-10 sm:px-12 lg:px-16">
            <div className="mb-10 lg:hidden">
              <BrainBrand />
            </div>
            <div className="hidden lg:block">
              <BrainBrand />
            </div>

            <div className="mt-10">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#d77880]">
                {mode === 'login' ? 'Welcome back' : 'Join the learning crew'}
              </p>
              <h2 className="font-display mt-2 text-4xl font-extrabold tracking-[-0.045em]">
                {mode === 'login' ? 'Your brain saved your seat.' : 'Create your Brain Box.'}
              </h2>
              <p className="mt-3 text-sm leading-6 text-[#737b95]">
                {mode === 'login'
                  ? 'Sign in to pick up where you left off.'
                  : 'The first account becomes the Trainer; every account after that starts as a Trainee.'}
              </p>
            </div>

            <div className="mt-8 grid grid-cols-2 rounded-2xl bg-[#f1f3f7] p-1.5">
              {(['login', 'signup'] as const).map((item) => (
                <button
                  key={item}
                  className={`rounded-xl px-4 py-3 text-sm font-bold transition ${
                    mode === item ? 'bg-white text-[#17204f] shadow-sm' : 'text-[#8a91a7]'
                  }`}
                  onClick={() => {
                    setMode(item)
                    setError('')
                  }}
                  type="button"
                >
                  {item === 'login' ? 'Sign in' : 'Create account'}
                </button>
              ))}
            </div>

            <form className="mt-7 space-y-4" onSubmit={submit}>
              {mode === 'signup' && (
                <label className="block">
                  <span className="mb-2 block text-xs font-bold text-[#565e78]">Your name</span>
                  <input
                    className="w-full rounded-2xl border border-[#dfe3ec] bg-white px-4 py-3.5 text-sm outline-none transition placeholder:text-[#b6bbc8] focus:border-[#17204f] focus:ring-4 focus:ring-[#17204f]/6"
                    name="name"
                    placeholder="Ada Lovelace"
                    required
                  />
                </label>
              )}
              <label className="block">
                <span className="mb-2 block text-xs font-bold text-[#565e78]">Email address</span>
                <input
                  className="w-full rounded-2xl border border-[#dfe3ec] bg-white px-4 py-3.5 text-sm outline-none transition placeholder:text-[#b6bbc8] focus:border-[#17204f] focus:ring-4 focus:ring-[#17204f]/6"
                  name="email"
                  type="email"
                  placeholder="you@company.com"
                  required
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-xs font-bold text-[#565e78]">Password</span>
                <input
                  className="w-full rounded-2xl border border-[#dfe3ec] bg-white px-4 py-3.5 text-sm outline-none transition placeholder:text-[#b6bbc8] focus:border-[#17204f] focus:ring-4 focus:ring-[#17204f]/6"
                  name="password"
                  type="password"
                  placeholder="At least 8 characters"
                  minLength={8}
                  required
                />
              </label>

              {error && (
                <div className="rounded-2xl border border-[#f0a3a7]/50 bg-[#fff1f1] px-4 py-3 text-sm font-medium text-[#a74650]">
                  {error}
                </div>
              )}

              <button
                className="group flex w-full items-center justify-center gap-3 rounded-2xl bg-[#17204f] px-5 py-4 text-sm font-extrabold text-white shadow-[0_12px_30px_rgba(23,32,79,.2)] transition hover:-translate-y-0.5 hover:bg-[#222d66] disabled:cursor-wait disabled:opacity-60"
                disabled={isPending}
                type="submit"
              >
                {isPending
                  ? 'Warming up the brain…'
                  : mode === 'login'
                    ? 'Sign in'
                    : 'Create account'}
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-[#dfe3ec]">
              <p className="mb-2.5 text-center text-xs font-bold text-[#8a91a7]">
                Prototype Quick Bypass (No Login Required)
              </p>
              <div className="grid grid-cols-2 gap-3">
                <Link
                  href="/app?role=trainer"
                  onClick={() => {
                    document.cookie = 'demo-role=trainer; path=/'
                  }}
                  className="block cursor-pointer text-center rounded-xl border border-[#dfe3ec] bg-[#f7f7f0] px-3 py-3 text-xs font-extrabold text-[#17204f] transition hover:bg-[#ecece2]"
                >
                  Enter as Trainer (Admin)
                </Link>
                <Link
                  href="/app?role=trainee"
                  onClick={() => {
                    document.cookie = 'demo-role=trainee; path=/'
                  }}
                  className="block cursor-pointer text-center rounded-xl border border-[#dfe3ec] bg-[#f7f7f0] px-3 py-3 text-xs font-extrabold text-[#17204f] transition hover:bg-[#ecece2]"
                >
                  Enter as Trainee (User)
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}
