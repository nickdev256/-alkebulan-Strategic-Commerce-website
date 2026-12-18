import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { isChristmasSeason } from '../lib/season.js';
import './ChristmasStars.css';

// Christmas decorations falling over the Home page (GSAP).
// - snowflakes, gold stars, small gifts and little Christmas trees fall from
//   the top of the screen to the bottom, swaying as they go, then start
//   again from the top
// - stars spin and twinkle; snowflakes turn slowly; gifts and trees only
//   wobble, so they stay the right way up
// - now and then a shooting star flies across the top of the screen
//
// Only shown in the Christmas season (1st December to 6th January), so it
// switches itself off afterwards. Nothing can be clicked or covered by it,
// and visitors who ask for less motion don't see it at all.

const ITEM_COUNT_DESKTOP = 40;
const ITEM_COUNT_PHONE = 20;

// The mix repeats in this order, so phones (which show only the first
// items) still get a bit of everything: half snowflakes, a quarter stars,
// and the rest gifts and trees.
const PATTERN = ['snow', 'star', 'snow', 'gift', 'snow', 'star', 'tree', 'snow'];

// Size range in pixels for each kind
const SIZES = {
  snow: [9, 18],
  star: [7, 15],
  gift: [12, 18],
  tree: [13, 20],
};

function Star() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 1.8l2.9 6.6 7.2.6-5.5 4.7 1.7 7-6.3-3.8-6.3 3.8 1.7-7L1.9 9l7.2-.6z" />
    </svg>
  );
}

function Snowflake() {
  // Six arms, each with a small V near its tip
  const arm = 'M12 12V2.5M12 6l-2.6-2.4M12 6l2.6-2.4';
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <g fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round">
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <path key={angle} d={arm} transform={`rotate(${angle} 12 12)`} />
        ))}
      </g>
    </svg>
  );
}

function Gift() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {/* Box and lid */}
      <rect x="3.5" y="10" width="17" height="11.5" rx="1.5" fill="#d62f2f" />
      <rect x="2.5" y="7" width="19" height="4.5" rx="1.2" fill="#ef4b3f" />
      {/* Gold ribbon and bow */}
      <rect x="10.6" y="7" width="2.8" height="14.5" fill="#f2c84b" />
      <path d="M12 7c-1.6-3.4-5.6-3.6-5.2-1.2C7.1 7.4 10 7.2 12 7zM12 7c1.6-3.4 5.6-3.6 5.2-1.2C16.9 7.4 14 7.2 12 7z" fill="#f2c84b" />
    </svg>
  );
}

function Tree() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {/* Three tiers, a trunk and a gold star on top */}
      <path d="M12 3.5l5 6h-2.4l4.2 5.2h-2.6l4 5H3.8l4-5H5.2l4.2-5.2H7z" fill="#2fa65a" />
      <rect x="10.6" y="19.6" width="2.8" height="3" rx="0.6" fill="#8a5a2b" />
      <path d="M12 0.6l.9 1.9 2 .2-1.5 1.4.4 2L12 5l-1.8 1.1.4-2-1.5-1.4 2-.2z" fill="#f7c948" />
      {/* Baubles */}
      <circle cx="10" cy="12" r="0.9" fill="#ff5a5a" />
      <circle cx="14.2" cy="15.6" r="0.9" fill="#f7c948" />
      <circle cx="9.4" cy="17.4" r="0.9" fill="#7fd3ff" />
    </svg>
  );
}

const SHAPES = { snow: Snowflake, star: Star, gift: Gift, tree: Tree };

function ChristmasStars() {
  const layerRef = useRef(null);
  const show = isChristmasSeason();

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const ctx = gsap.context(() => {
      const items = gsap.utils.toArray('.xmas-star', layer);
      const phone = window.innerWidth < 760;

      items.forEach((item, index) => {
        // Fewer decorations on phones
        if (phone && index >= ITEM_COUNT_PHONE) {
          item.style.display = 'none';
          return;
        }

        const kind = item.dataset.kind;
        const inner = item.firstElementChild;
        const size = gsap.utils.random(SIZES[kind][0], SIZES[kind][1], 1);
        gsap.set(item, { width: size, height: size });

        // Sway from side to side all the time (snow drifts the most)
        gsap.to(inner, {
          x: () => gsap.utils.random(kind === 'snow' ? -60 : -40, kind === 'snow' ? 60 : 40),
          duration: gsap.utils.random(2.2, 4),
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1,
        });

        if (kind === 'gift' || kind === 'tree') {
          // Gifts and trees rock gently but stay upright
          gsap.fromTo(
            inner,
            { rotation: -14 },
            {
              rotation: 14,
              duration: gsap.utils.random(1.4, 2.4),
              ease: 'sine.inOut',
              yoyo: true,
              repeat: -1,
            }
          );
        } else {
          // Stars spin; snowflakes turn more slowly
          gsap.to(inner, {
            rotation: gsap.utils.random([-360, 360]),
            duration: kind === 'star' ? gsap.utils.random(6, 12) : gsap.utils.random(10, 18),
            ease: 'none',
            repeat: -1,
          });
        }

        if (kind === 'star') {
          // Stars twinkle
          gsap.to(inner, {
            opacity: gsap.utils.random(0.35, 0.6),
            scale: 0.8,
            duration: gsap.utils.random(0.6, 1.4),
            ease: 'sine.inOut',
            yoyo: true,
            repeat: -1,
            delay: gsap.utils.random(0, 2),
          });
        }

        // Fall from top to bottom, then start again from a new place.
        // Gifts and trees are a little heavier, so they fall a bit faster.
        const heavy = kind === 'gift' || kind === 'tree';
        const fall = (firstTime) => {
          const height = window.innerHeight;
          gsap.set(item, {
            x: gsap.utils.random(0, window.innerWidth - size),
            y: firstTime ? gsap.utils.random(-height, -30) : -40,
            opacity: gsap.utils.random(0.7, 1),
          });
          gsap.to(item, {
            y: height + 40,
            duration: heavy ? gsap.utils.random(7, 12) : gsap.utils.random(8, 16),
            ease: 'none',
            delay: firstTime ? gsap.utils.random(0, 4) : gsap.utils.random(0, 2),
            onComplete: () => fall(false),
          });
        };
        fall(true);
      });

      // A shooting star flies across the top every few seconds
      const shooting = layer.querySelector('.xmas-shooting');
      const shoot = () => {
        const width = window.innerWidth;
        const fromLeft = Math.random() > 0.5;
        const startX = fromLeft ? gsap.utils.random(-40, width * 0.3) : gsap.utils.random(width * 0.7, width + 40);
        const startY = gsap.utils.random(40, window.innerHeight * 0.3);
        const travel = gsap.utils.random(width * 0.35, width * 0.6);
        gsap
          .timeline({ delay: gsap.utils.random(4, 9), onComplete: shoot })
          .set(shooting, {
            x: startX,
            y: startY,
            rotation: fromLeft ? 18 : 162,
            opacity: 0,
            scaleX: 0.3,
          })
          .to(shooting, { opacity: 1, scaleX: 1, duration: 0.25, ease: 'power1.out' })
          .to(shooting, {
            x: fromLeft ? startX + travel : startX - travel,
            y: startY + travel * 0.32,
            duration: 1.1,
            ease: 'power1.in',
          }, 0)
          .to(shooting, { opacity: 0, duration: 0.35, ease: 'power1.in' }, 0.8);
      };
      shoot();
    }, layer);

    return () => ctx.revert();
  }, []);

  if (!show) return null;

  return (
    <div className="xmas-stars" ref={layerRef} aria-hidden="true">
      {Array.from({ length: ITEM_COUNT_DESKTOP }, (_, index) => {
        const kind = PATTERN[index % PATTERN.length];
        const Shape = SHAPES[kind];
        return (
          <span className={`xmas-star xmas-star--${kind}`} data-kind={kind} key={index}>
            <span className="xmas-star-inner">
              <Shape />
            </span>
          </span>
        );
      })}
      <span className="xmas-shooting" />
    </div>
  );
}

export default ChristmasStars;
