import type { ReactNode } from 'react';

import Notifications from './Notifications';
import ProfileButton from './ProfileButton';
import Title from './Title';
import styles from './TopNav.module.css';

interface TopNavProps {
  left?: ReactNode;
  right?: ReactNode;
}

function TopNav({ left = <Notifications />, right = <ProfileButton /> }: TopNavProps) {
  return (
    <div className={styles.navBar}>
      {left}
      <Title />
      {right}
    </div>
  );
}

export default TopNav;
