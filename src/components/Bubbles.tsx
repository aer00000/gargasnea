import type { CSSProperties } from 'react';

import styles from './Bubbles.module.css';

const BUBBLE_COUNT = 75;

const BUBBLES = Array.from({ length: BUBBLE_COUNT }, (_, index) => ({
  id: `bubble-${String(index)}`,
  left: `${(Math.random() * 100).toFixed(1)}%`,
  size: `${(0.5 + Math.random() * 1).toFixed(2)}vw`,
  duration: `${(3.2 + Math.random() * 1.8).toFixed(2)}s`,
  delay: `${(Math.random() * 3.5).toFixed(2)}s`
}));

function Bubbles() {
    return (
        <div>
            {BUBBLES.map((bubble) => (
                <span
                    key={bubble.id}
                    className={styles.bubble}
                    style={
                    {
                        '--left': bubble.left,
                        '--size': bubble.size,
                        '--duration': bubble.duration,
                        '--delay': bubble.delay
                    } as CSSProperties
                    }
                />
            ))}
        </div>
    )
}

export default Bubbles;