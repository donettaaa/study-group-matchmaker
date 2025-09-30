// src/components/ParticleCanvas.jsx
import React, { useEffect, useRef } from "react";

/*
 ParticleCanvas: full-screen-ish canvas that sits behind content.
 - particles spawn and float, parallax with mouse.
 - cheap, optimized for many particles.
 Usage: <ParticleCanvas keyPrefix="profile" intensity={0.8} />
*/

export default function ParticleCanvas({ intensity = 1, colorPalette, keyPrefix = "" }) {
  const ref = useRef(null);
  const raf = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if(!canvas) return;
    const ctx = canvas.getContext("2d");
    let w = canvas.width = canvas.clientWidth;
    let h = canvas.height = canvas.clientHeight;

    const palette = colorPalette || ["#FFB997","#276EF1","#4DB6A3","#A79DF7","#F8D049"];
    const count = Math.max(12, Math.round(18 * Math.min(1.6, intensity + 0.6)));

    const particles = Array.from({length:count}).map((_,i) => {
      const size = 10 + Math.random()*36;
      return {
        id: i,
        x: Math.random()*w,
        y: Math.random()*h,
        vx: (Math.random()-0.5) * (0.2 + intensity*0.8),
        vy: -0.2 - Math.random()*0.6 - intensity*0.2,
        size,
        color: palette[Math.floor(Math.random()*palette.length)],
        sway: Math.random()*Math.PI*2,
        swayAmp: 6 + Math.random()*26,
        alpha: 0.6 - Math.random()*0.35
      };
    });

    let mouse = {x: w/2, y: h/2};

    function onResize(){
      w = canvas.width = canvas.clientWidth;
      h = canvas.height = canvas.clientHeight;
    }
    window.addEventListener("resize", onResize);

    function onMove(e){
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    }
    window.addEventListener("mousemove", onMove);

    function draw(){
      ctx.clearRect(0,0,w,h);
      particles.forEach((p) => {
        p.x += p.vx + Math.sin((p.sway += 0.01)) * 0.4;
        p.y += p.vy;
        // respawn if out
        if(p.y + p.size < -60 || p.x < -120 || p.x > w+120){
          p.x = Math.random()*w;
          p.y = h + Math.random()*80;
          p.vx = (Math.random()-0.5) * (0.2 + intensity*0.8);
          p.vy = -0.2 - Math.random()*0.6 - intensity*0.2;
        }
        // parallax with mouse
        const dx = (mouse.x - w/2) * 0.002 * (p.size/20);
        const dy = (mouse.y - h/2) * 0.002 * (p.size/20);
        const px = p.x + dx;
        const py = p.y + dy;

        // draw bubble-ish particle with radial gradient
        const r = p.size;
        const g = ctx.createRadialGradient(px - r*0.2, py - r*0.3, r*0.1, px, py, r);
        g.addColorStop(0, `${p.color}`);
        g.addColorStop(0.6, `${p.color}88`);
        g.addColorStop(1, `${p.color}22`);

        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(px, py, r, r*0.8, 0, 0, Math.PI*2);
        ctx.fill();
      });
      raf.current = requestAnimationFrame(draw);
    }
    raf.current = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf.current);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("mousemove", onMove);
    };
  }, [intensity, colorPalette, keyPrefix]);

  return (
    <canvas
      ref={ref}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        zIndex: 0,
        pointerEvents: "none",
        borderRadius: "0"
      }}
      aria-hidden
    />
  );
}
