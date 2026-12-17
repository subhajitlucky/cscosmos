'use client';

import React from 'react';
import { LessonLab, type FlowVisualizerType } from '../LessonLabs';

interface FlowVisualizerProps {
  type: FlowVisualizerType;
  topicId?: string;
}

const FlowVisualizer: React.FC<FlowVisualizerProps> = ({ type, topicId }) => {
  return (
    <div className="min-h-[320px] w-full">
      <LessonLab type={type} topicId={topicId} />
    </div>
  );
};

export default FlowVisualizer;
