'use client'

import type { Media as MediaType, Product } from '@/payload-types'

import { Media } from '@/components/Media'
import { useSearchParams } from 'next/navigation'
import React, { useCallback, useEffect, useState } from 'react'

import useEmblaCarousel from 'embla-carousel-react'
import { DefaultDocumentIDType } from 'payload'

type GalleryItem = NonNullable<Product['gallery']>[number]

type Props = {
  gallery: NonNullable<Product['gallery']>
}

export const Gallery: React.FC<Props> = ({ gallery }) => {
  const searchParams = useSearchParams()
  const [current, setCurrent] = useState(0)
  const [open, setOpen] = useState(false)
  const [mainRef, mainApi] = useEmblaCarousel({ align: 'start', loop: gallery.length > 1 })
  const [lightboxRef, lightboxApi] = useEmblaCarousel({ align: 'start', loop: gallery.length > 1 })

  const show = useCallback(
    (index: number) => {
      const next = (index + gallery.length) % gallery.length
      setCurrent(next)
      mainApi?.scrollTo(next)
      lightboxApi?.scrollTo(next)
    },
    [gallery.length, lightboxApi, mainApi],
  )

  useEffect(() => {
    if (!mainApi) return
    const onSelect = () => setCurrent(mainApi.selectedScrollSnap())
    mainApi.on('select', onSelect)
    return () => {
      mainApi.off('select', onSelect)
    }
  }, [mainApi])

  useEffect(() => {
    if (!lightboxApi) return
    const onSelect = () => setCurrent(lightboxApi.selectedScrollSnap())
    lightboxApi.on('select', onSelect)
    return () => {
      lightboxApi.off('select', onSelect)
    }
  }, [lightboxApi])

  useEffect(() => {
    const values = Array.from(searchParams.values())
    const index = gallery.findIndex((item) => {
      if (!item.variantOption) return false
      const variantID: DefaultDocumentIDType =
        typeof item.variantOption === 'object' ? item.variantOption.id : item.variantOption
      return values.includes(String(variantID))
    })
    if (index !== -1) show(index)
  }, [gallery, searchParams, show])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
      if (event.key === 'ArrowRight') show(current + 1)
      if (event.key === 'ArrowLeft') show(current - 1)
    }
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [current, open, show])

  const item = gallery[current]
  if (!item || typeof item.image !== 'object') return null

  return (
    <div className="grid gap-3">
      <div className="overflow-hidden" ref={mainRef}>
        <div className="flex">
          {gallery.map((entry, index) => (
            <button
              className="min-w-0 shrink-0 grow-0 basis-full"
              key={frameKey(entry, index)}
              onClick={() => setOpen(true)}
              type="button"
            >
              <Frame entry={entry} />
            </button>
          ))}
        </div>
      </div>
      <p className="text-sm text-neutral-500">
        {current + 1} / {gallery.length}
      </p>
      {gallery.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {gallery.map((entry, index) => {
            if (typeof entry.image !== 'object') return null
            return (
              <button
                className={`relative h-16 w-16 shrink-0 overflow-hidden rounded border ${index === current ? 'border-current' : 'border-transparent opacity-70'}`}
                key={frameKey(entry, index)}
                onClick={() => show(index)}
                type="button"
              >
                <Media
                  fill
                  imgClassName="object-contain"
                  resource={entry.image}
                />
                {entry.videoUrl ? <PlayMark /> : null}
              </button>
            )
          })}
        </div>
      ) : null}
      {open ? (
        <div className="fixed inset-0 z-50 flex flex-col bg-black text-white" role="dialog">
          <div className="flex items-center justify-between px-4 py-3">
            <p>
              {current + 1} / {gallery.length}
            </p>
            <button className="px-3 py-2" onClick={() => setOpen(false)} type="button">
              Закрыть
            </button>
          </div>
          <div className="relative min-h-0 flex-1">
            <div className="h-full overflow-hidden" ref={lightboxRef}>
              <div className="flex h-full">
                {gallery.map((entry, index) => (
                  <div className="min-w-0 shrink-0 grow-0 basis-full" key={frameKey(entry, index)}>
                    <Frame entry={entry} fullscreen />
                  </div>
                ))}
              </div>
            </div>
            {gallery.length > 1 ? (
              <>
                <button
                  className="absolute left-2 top-1/2 -translate-y-1/2 px-3 py-4"
                  onClick={() => show(current - 1)}
                  type="button"
                >
                  ←
                </button>
                <button
                  className="absolute right-2 top-1/2 -translate-y-1/2 px-3 py-4"
                  onClick={() => show(current + 1)}
                  type="button"
                >
                  →
                </button>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}

function Frame({ entry, fullscreen = false }: { entry: GalleryItem; fullscreen?: boolean }) {
  if (typeof entry.image !== 'object') return null
  if (entry.videoUrl) {
    return (
      <div className={`grid place-items-center ${fullscreen ? 'h-full' : 'aspect-square'} bg-neutral-100`}>
        <video className="max-h-full max-w-full" controls poster={poster(entry.image)} src={entry.videoUrl} />
      </div>
    )
  }
  return (
    <Media
      className={fullscreen ? 'h-full' : 'aspect-square bg-neutral-50'}
      imgClassName="h-full w-full object-contain"
      resource={entry.image}
    />
  )
}

function PlayMark() {
  return (
    <span className="absolute inset-0 grid place-items-center bg-black/30 text-xs text-white">Видео</span>
  )
}

function poster(image: MediaType): string | undefined {
  return image.url || undefined
}

function frameKey(entry: GalleryItem, index: number) {
  const imageId = typeof entry.image === 'object' ? entry.image.id : entry.image
  return `${imageId}-${index}`
}
