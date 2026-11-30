/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AppRouter } from './app/router';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AppRouter />
      </BrowserRouter>
    </MotionConfig>
  );
}
