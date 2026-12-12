//import { useState } from 'react';

import Feed from './components/home/Feed.tsx';
import NavbarWrapper from './components/NavbarWrapper.tsx';
import styles from './Home.module.css';

function Home() {
  return (
    <NavbarWrapper>
      <main className={styles.page}>
        <Feed />
      </main>
    </NavbarWrapper>
  );
}

export default Home;
