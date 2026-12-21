import React, { useEffect, useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { computeScrollParallaxOffset, computeTiltTransform } from '../utils/reactiveMotion';

interface ReactiveImageFrameProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
  maxTiltDeg?: number;
  maxShiftPx?: number;
  sheenTint?: 'green' | 'orange' | 'neutral';
  enableScrollParallax?: boolean;
  scrollAmplitudePx?: number;
  interactive?: boolean;
  overlay?: React.ReactNode;
}

/**
 * Reusable image frame supporting optional pointer-reactive 3D tilt and scroll parallax.
 * Defaults to a calm, grounded frame (interactive = false) so tilt is reserved strictly
 * for focal showcase cards.
 */
export const ReactiveImageFrame: React.FC<ReactiveImageFrameProps> = ({
  src,
  alt,
  className = '',
  imgClassName = '',
  loading = 'lazy',
  fetchPriority = loading === 'eager' ? 'high' : 'auto',
  maxTiltDeg = 5,
  maxShiftPx = 10,
  sheenTint = 'green',
  enableScrollParallax = false,
  scrollAmplitudePx = 18,
  interactive = false,
  overlay,
}) => {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  useEffect(() => {
    if (!enableScrollParallax) return;
    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    let rafId = 0;
    const updateScroll = () => {
      rafId = 0;
      const el = frameRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const offsetY = computeScrollParallaxOffset(
        rect.top,
        rect.height,
        window.innerHeight || 900,
        scrollAmplitudePx
      );
      el.style.setProperty('--ri-scroll-y', `${offsetY}px`);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateScroll);
    };

    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [enableScrollParallax, scrollAmplitudePx]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || e.pointerType === 'touch') return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const el = frameRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const normX = (e.clientX - rect.left) / rect.width;
    const normY = (e.clientY - rect.top) / rect.height;
    const state = computeTiltTransform(normX, normY, maxTiltDeg, maxShiftPx);
    el.style.setProperty('--ri-rx', `${state.rotateX}deg`);
    el.style.setProperty('--ri-ry', `${state.rotateY}deg`);
    el.style.setProperty('--ri-tx', `${state.shiftX}px`);
    el.style.setProperty('--ri-ty', `${state.shiftY}px`);
    el.style.setProperty('--ri-gx', `${state.glareX}%`);
    el.style.setProperty('--ri-gy', `${state.glareY}%`);
    el.style.setProperty('--ri-scale', '1.06');
    el.dataset.active = 'true';
  };

  const handlePointerLeave = () => {
    if (!interactive) return;
    const el = frameRef.current;
    if (!el) return;
    el.style.setProperty('--ri-rx', '0deg');
    el.style.setProperty('--ri-ry', '0deg');
    el.style.setProperty('--ri-tx', '0px');
    el.style.setProperty('--ri-ty', '0px');
    el.style.setProperty('--ri-gx', '50%');
    el.style.setProperty('--ri-gy', '50%');
    el.style.setProperty('--ri-scale', enableScrollParallax ? '1.05' : '1');
    el.dataset.active = 'false';
  };

  const sheenColor =
    sheenTint === 'orange'
      ? 'rgba(217, 120, 40, 0.22)'
      : sheenTint === 'neutral'
      ? 'rgba(255, 255, 255, 0.34)'
      : 'rgba(22, 128, 69, 0.20)';

  return (
    <div
      ref={frameRef}
      data-active="false"
      onPointerMove={interactive ? handlePointerMove : undefined}
      onPointerLeave={interactive ? handlePointerLeave : undefined}
      className={`reactive-img-frame relative overflow-hidden bg-[#F6F9F7] ${className}`}
      style={
        {
          '--ri-rx': '0deg',
          '--ri-ry': '0deg',
          '--ri-tx': '0px',
          '--ri-ty': '0px',
          '--ri-gx': '50%',
          '--ri-gy': '50%',
          '--ri-scale': enableScrollParallax ? '1.05' : '1',
          '--ri-scroll-y': '0px',
          '--ri-sheen': sheenColor,
        } as React.CSSProperties
      }
    >
      <div className={interactive ? 'reactive-img-tilt h-full w-full relative overflow-hidden' : 'h-full w-full relative overflow-hidden'}>
        {hasError ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#F6F9F7] via-white to-[#FDF8F3] p-6 text-center">
            <ShieldCheck className="h-8 w-8 text-[#168045]" />
            <span className="text-xs font-semibold text-[#112419]">{alt}</span>
          </div>
        ) : (
          <img
            ref={imgRef}
            src={src}
            alt={alt}
            loading={loading}
            decoding="async"
            fetchPriority={fetchPriority}
            referrerPolicy="no-referrer"
            onError={() => setHasError(true)}
            className={`${interactive ? 'reactive-img-media' : 'transition-transform duration-500 ease-out group-hover:scale-[1.03]'} h-full w-full object-cover ${imgClassName}`}
          />
        )}

        {/* Dynamic Light Sheen Tracking Pointer (only on interactive focal cards) */}
        {interactive && (
          <div aria-hidden="true" className="reactive-img-sheen pointer-events-none absolute inset-0" />
        )}

        {overlay}
      </div>
    </div>
  );
};
