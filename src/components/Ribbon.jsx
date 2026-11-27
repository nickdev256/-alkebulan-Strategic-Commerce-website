import './Ribbon.css';

/*
 * A strip of items that scrolls sideways in a continuous loop.
 * The list is drawn twice so the loop has no gap; the copy is hidden from
 * screen readers. Hovering pauses it, and it stays still for visitors who
 * prefer reduced motion.
 */
export default function Ribbon({ items, label, className = '', speed = 40, reverse = false, repeat = 1 }) {
  // `repeat` draws the items several times inside each list, so a short
  // list (e.g. three partner logos) is still wider than a large screen and
  // the loop never shows a gap. Repeats are hidden from screen readers.
  const renderList = (copy) => (
    <ul className="ribbon-list" aria-hidden={copy || undefined}>
      {Array.from({ length: repeat }, (_, round) =>
        items.map((item) => (
          <li key={`${round}-${item.key}`} aria-hidden={round > 0 || undefined}>
            {item.content}
          </li>
        ))
      )}
    </ul>
  );

  return (
    <div
      className={`ribbon ${className}${reverse ? ' ribbon--reverse' : ''}`}
      role="region"
      aria-label={label}
      style={{ '--ribbon-speed': `${speed}s` }}
    >
      <div className="ribbon-track">
        {renderList(false)}
        {renderList(true)}
      </div>
    </div>
  );
}
