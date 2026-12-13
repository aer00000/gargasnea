import type { ReactNode } from 'react';

import BotNav from './BotNav.tsx';
import styles from './NavbarWrapper.module.css';
import TopNav from './TopNav.tsx';

interface NavbarWrapperProps {
  children: ReactNode;
  topLeft?: ReactNode;
  topRight?: ReactNode;
}

function NavbarWrapper({ children, topLeft, topRight }: NavbarWrapperProps) {
  return (
    <div className={styles.container}>
      <TopNav left={topLeft} right={topRight} />
      <div className={styles.childContainer}>{children}</div>
      <BotNav />
    </div>
  );
}

export default NavbarWrapper;
