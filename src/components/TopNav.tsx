import type { ReactNode } from 'react';

import { useUserData } from '../hooks/useUserData';
import Notifications from './Notifications';
import ProfilePicture from './ProfilePicture';
import Title from './Title';
import styles from './TopNav.module.css';

interface TopNavProps {
  left?: ReactNode;
  right?: ReactNode;
}

function TopNav({ left, right }: TopNavProps) {
  const { authUser } = useUserData();

  return (
    <div className={styles.navBar}>
      {left ?? <Notifications />}
      <Title />
      {right ?? <ProfilePicture size={40} user_id={authUser?.id} linkToProfile />}
    </div>
  );
}

export default TopNav;
