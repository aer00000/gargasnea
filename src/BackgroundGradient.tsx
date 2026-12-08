// import type { CSSProperties } from 'react';
import type { ReactNode } from 'react';

import styles from './BackgroundGradient.module.css';

function BackgroundGradient({ children }: { children: ReactNode }) {
    return (
        <div className={styles.gradient}>{children}</div>
    );
}

export default BackgroundGradient;