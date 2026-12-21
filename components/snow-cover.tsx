'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { withBasePath } from '@/lib/paths';
import { reducedMotion } from './motion';

type Crystal = {
  color: string;
  weight: number;
  arm: [number, number][][];
};

const crystalDesigns: Crystal[] = [
  { // Dendrite: a long stem and two tiers of paired branches.
    color: '#688eb2', weight: 1.18,
    arm: [
      [[0, 0], [16, 0]],
      [[7.5, -3.5], [4.1, 0], [7.5, 3.5]],
      [[13, -4], [9.2, 0], [13, 4]],
    ],
  },
  { // Crystal star: one edge of the central hexagon belongs to each arm.
    color: '#789ab8', weight: 1.22,
    arm: [
      [[3.4, 0], [1.7, 2.94]],
      [[3.4, 0], [10.5, 0]],
      [[8.9, -2.7], [6.2, 0], [8.9, 2.7]],
      [[10.5, 0], [13.4, -2.1], [16, 0], [13.4, 2.1], [10.5, 0]],
    ],
  },
  { // Frost bloom: six faceted petals with a fine ridge inside each one.
    color: '#80a2c2', weight: 1.28,
    arm: [
      [[2.1, 0], [6.3, -2.8], [10.8, -2.4], [16, 0], [10.8, 2.4], [6.3, 2.8], [2.1, 0]],
      [[5.7, 0], [12, 0]],
    ],
  },
];

const crystalRadius = 16;
const spritePadding = 2;

function prepareSnowSprites() {
  return crystalDesigns.map(({ color, weight, arm }) => {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 96;
    const ctx = sprite.getContext('2d')!;
    const scale = sprite.width / ((crystalRadius + spritePadding) * 2);
    ctx.translate(sprite.width / 2, sprite.height / 2);
    ctx.scale(scale, scale);
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let branch = 0; branch < 6; branch++) {
      for (const [first, ...points] of arm) {
        ctx.moveTo(...first);
        for (const point of points) ctx.lineTo(...point);
      }
      ctx.rotate(Math.PI / 3);
    }
    ctx.stroke();
    return sprite;
  });
}

function createFlakes(width: number, height: number, sprites: HTMLCanvasElement[]) {
  const count = Math.min(112, Math.max(32, Math.round(width * height / 17000)));
  return Array.from({ length: count }, (_, index) => {
    const depth = Math.random();
    const speck = index % 19 === 0;
    return {
      x: Math.random() * width, y: Math.random() * height,
      dx: 0, dy: 0,
      radius: speck ? 0.8 + depth * 0.55 : 5 + depth * 11,
      opacity: speck ? 0.18 + depth * 0.13 : 0.36 + depth * 0.39,
      fall: speck ? 9 + depth * 7 : 17 + depth * 38,
      wind: 2.8 + depth * 5,
      sway: 7 + depth * 16,
      swing: 0.36 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      angle: Math.random() * Math.PI * 2,
      spin: (0.11 + Math.random() * 0.29) * (Math.random() < 0.5 ? -1 : 1),
      sprite: speck ? null : sprites[index % sprites.length],
    };
  });
}

type SnowWind = { x: number; y: number; at: number };
const transitionMs = 840;

function Snow({ wind, entering }: { wind: React.RefObject<SnowWind | undefined>; entering: React.RefObject<number> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext('2d');
    if (!element || !ctx) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sprites = prepareSnowSprites();
    let width = 0, height = 0, frame = 0, lastTime: number | undefined;
    let flakes: ReturnType<typeof createFlakes> = [];
    let pointer: SnowWind | undefined;

    const draw = (seconds: number) => {
      ctx.clearRect(0, 0, width, height);
      const artworkWidth = Math.min(300, width / 2);
      const artworkHeight = Math.min(175, height / 4);
      const now = performance.now();
      const whirl = !motion.matches && entering.current ? Math.min(1, (now - entering.current) / transitionMs) : 0;
      for (const flake of flakes) {
        if (seconds && !whirl) {
          for (const [$point, radius, strength, life] of [[pointer, 112, 360, 240], [wind.current, 255, 860, 580]] as const) {
            if (!$point || now - $point.at > life) continue;
            const x = flake.x - $point.x;
            const y = flake.y - $point.y;
            const distance = Math.hypot(x, y);
            if (distance > 1 && distance < radius) {
              const push = strength * (1 - distance / radius) * seconds;
              flake.dx += x / distance * push;
              flake.dy += y / distance * push;
            }
          }
          const friction = Math.exp(-3 * seconds);
          flake.dx *= friction;
          flake.dy *= friction;
        }
        flake.x += (flake.wind + flake.dx) * seconds;
        flake.y += (flake.fall + flake.dy) * seconds;
        flake.phase += flake.swing * seconds;
        flake.angle += flake.spin * seconds;
        const edge = flake.radius + spritePadding + 2;
        if (flake.y > height + edge) {
          flake.y = -edge;
          flake.x = Math.random() * width;
        }
        const side = edge + flake.sway;
        if (flake.x > width + side) flake.x = -side;
        if (flake.x < -side) flake.x = width + side;
        if (flake.y < -edge * 2) flake.y = height + edge;
        let x = flake.x + Math.sin(flake.phase) * flake.sway;
        let y = flake.y;
        if (whirl) {
          const cx = width / 2, cy = height * .44;
          const angle = Math.atan2(y - cy, x - cx) + whirl * Math.PI * 1.7;
          const radius = Math.hypot(x - cx, y - cy) * (1 - whirl ** 1.6);
          x = cx + Math.cos(angle) * radius;
          y = cy + Math.sin(angle) * radius;
        }
        // Keep the calligraphy quiet while snow continues to pass over it.
        const quietX = Math.min(1, Math.max(0, (artworkWidth - Math.abs(x - width / 2)) / 55));
        const quietY = Math.min(1, Math.max(0, (artworkHeight - Math.abs(y - height * 0.37)) / 70));
        ctx.globalAlpha = flake.opacity * (whirl ? 1 - whirl ** 3 : 1 - quietX * quietY * 0.7);
        if (flake.sprite) {
          const halfSize = flake.radius * (crystalRadius + spritePadding) / crystalRadius;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(flake.angle + whirl * 5);
          ctx.drawImage(flake.sprite, -halfSize, -halfSize, halfSize * 2, halfSize * 2);
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.fillStyle = '#80a2c2';
          ctx.arc(x, y, flake.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };
    const animate = (time: number) => {
      draw(lastTime === undefined ? 0 : Math.min((time - lastTime) / 1000, 0.05));
      lastTime = time;
      frame = requestAnimationFrame(animate);
    };
    const syncMotion = () => {
      cancelAnimationFrame(frame);
      lastTime = undefined;
      draw(0);
      if (!motion.matches && !document.hidden) frame = requestAnimationFrame(animate);
    };
    const resize = () => {
      width = element.clientWidth;
      height = element.clientHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      element.width = Math.round(width * ratio);
      element.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      flakes = createFlakes(width, height, sprites);
      syncMotion();
    };
    resize();
    const move = (event: PointerEvent) => { pointer = { x: event.clientX, y: event.clientY, at: performance.now() }; };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', syncMotion);
    motion.addEventListener('change', syncMotion);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', move);
      document.removeEventListener('visibilitychange', syncMotion);
      motion.removeEventListener('change', syncMotion);
    };
  }, [entering, wind]);
  return <canvas ref={canvas} className="snow" aria-hidden="true" />;
}

export function SnowCover({ background }: { background: string }) {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const wind = useRef<SnowWind | undefined>(undefined);
  const entering = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return <main className={'snow-cover' + (leaving ? ' cover-leaving' : '')} onPointerDown={(event) => {
    wind.current = { x: event.clientX, y: event.clientY, at: performance.now() };
  }}>
    <Snow wind={wind} entering={entering} />
    <div className="cover-brand"><img src={withBasePath('/images/site-mark.svg')} alt="" width={34} height={34} />贵大机械 · 保研经验站</div>
    <div className="cover-center">
      <h1 className="sr-only">大雪深埋來時路，不要把夢想埋沒</h1>
      <img className="cover-artwork" src={withBasePath(background)} alt="" fetchPriority="high" />
      <Link className="cover-entry" href="/home/" onNavigate={(event) => {
        if (reducedMotion()) return;
        event.preventDefault();
        if (entering.current) return;
        entering.current = performance.now();
        setLeaving(true);
        timer.current = setTimeout(() => router.push('/home/'), transitionMs);
      }}>点击进入经验站 <ArrowRight size={17} aria-hidden="true" /></Link>
    </div>
    <footer className="cover-footer">贵大机械学子自发共建 · 公益保研分享站</footer>
  </main>;
}
