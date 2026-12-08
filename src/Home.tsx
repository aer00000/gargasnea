//import { useState } from 'react';

import Feed from './components/home/Feed.tsx';
import styles from './home.module.css';

function Home() {
  return (
    <div className={styles.page}>
      <Feed />
    </div>
  );
}

export default Home;
