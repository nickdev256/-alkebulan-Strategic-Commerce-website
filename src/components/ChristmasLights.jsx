import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { isChristmasSeason } from '../lib/season.js';
import './ChristmasLights.css';

// A string of coloured fairy lights hanging below the navbar
// during the Christmas season (see lib/season.js). Each bulb twinkles on its
// own rhythm (GSAP). Visitors who ask for less motion see them lit but still.
// Phones show every other bulb, so they are not crowded.

const BULB_COUNT = 36;
const COLOURS = ['red', 'gold', 'green', 'blue', 'pink'];

// The wire dips between the bulbs: one scallop per bulb, drawn in a
// 1000 × 20 box that stretches to the header's width.
const WIRE_PATH = Array.from({ length: BULB_COUNT }, (_, index) => {
  const step = 1000 / BULB_COUNT;
  const start = index * step;
  return `${index === 0 ? `M${start} 4` : ''} Q${start + step / 2} 14 ${start + step} 4`;
}).join(' ');

function ChristmasLights() {
  const stringRef = useRef(null);
  const show = isChristmasSeason();

  useEffect(() => {
    const string = stringRef.current;
    if (!string) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const ctx = gsap.context(() => {
      gsap.utils.toArray('.xmas-bulb-glass', string).forEach((glass) => {
        // Dim and brighten again, each bulb at its own pace
        gsap.fromTo(
          glass,
          { opacity: 1 },
          {
            opacity: gsap.utils.random(0.25, 0.5),
            duration: gsap.utils.random(0.5, 1.3),
            ease: 'sine.inOut',
            yoyo: true,
            repeat: -1,
            delay: gsap.utils.random(0, 2),
          }
        );
      });
      // The whole string sways very slightly
      gsap.to(string.querySelectorAll('.xmas-bulb'), {
        rotation: (index) => (index % 2 ? 7 : -7),
        duration: 2.4,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
        transformOrigin: '50% 0%',
      });
    }, string);

    return () => ctx.revert();
  }, []);

  if (!show) return null;

  return (
    <div className="xmas-lights" ref={stringRef} aria-hidden="true">
      <svg className="xmas-lights-wire" viewBox="0 0 1000 20" preserveAspectRatio="none" focusable="false">
        <path d={WIRE_PATH} />
      </svg>
      {Array.from({ length: BULB_COUNT }, (_, index) => (
        <span
          className={`xmas-bulb xmas-bulb--${COLOURS[index % COLOURS.length]}`}
          key={index}
          style={{ left: `${((index + 0.5) / BULB_COUNT) * 100}%` }}
        >
          <span className="xmas-bulb-cap" />
          <span className="xmas-bulb-glass" />
        </span>
      ))}
    </div>
  );
}

export default ChristmasLights;
