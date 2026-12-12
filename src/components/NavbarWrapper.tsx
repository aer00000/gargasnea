// import type { CSSProperties } from 'react';
import type { ReactNode } from 'react';

import BotNav from './BotNav.tsx';
import styles from './NavbarWrapper.module.css';
import TopNav from './TopNav.tsx';

function NavbarWrapper({ children }: { children: ReactNode }) {
  return (
    <div className={styles.container}>
      <TopNav />
      <div className={styles.childContainer}>{children}</div>
      <BotNav />
    </div>
  );
}

export default NavbarWrapper;
