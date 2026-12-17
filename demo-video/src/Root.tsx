import React from 'react';
import { Composition } from 'remotion';
import { SentinelDemo } from './SentinelDemo';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="SentinelDemo"
      component={SentinelDemo}
      durationInFrames={765}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};
